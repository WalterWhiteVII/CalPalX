import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { FoodItemRow } from '../components/FoodItemRow';
import { getUploadQuotaStatus } from '../core/auth';
import {
  buildScannedFoodItem,
  lookupBarcodeOpenFoodFacts,
  recalcItemGrams,
  searchLocalFoods,
  searchOpenFoodFactsApi,
  searchUsdaFdcApi,
  sumMealTotals,
} from '../core/nutritionDb';
import { analyzeMealPhoto, buildOfflineDemoScan, FREE_LLM_PROVIDERS } from '../core/photoAnalyzer';
import { persistNutritionCache } from '../storage/store';
import { COLORS, SHADOW } from '../theme/colors';
import {
  LlmSettings,
  MealEntry,
  MealType,
  NutritionPer100g,
  ScannedFoodItem,
  UserAccount,
} from '../types';

type ScanMode = 'photo' | 'search' | 'barcode';
export type MealSourceMethod = 'photo' | 'search' | 'barcode' | 'demo';

interface ScanScreenProps {
  selectedDate: string;
  account: UserAccount;
  llmSettings: LlmSettings;
  onSaveMeal: (meal: MealEntry, sourceMethod: MealSourceMethod) => void;
  onPhotoScanSuccess: (meta: {
    tokensUsed: number;
    groundedRatio: number;
    mealTitle: string;
    provider: string;
    model: string;
  }) => void;
  onPhotoScanError: (errorMessage: string, provider: string, model: string) => void;
  onOpenSettings: () => void;
}

const MEAL_TYPES: { id: MealType; label: string }[] = [
  { id: 'breakfast', label: '🍳 Breakfast' },
  { id: 'lunch', label: '🥗 Lunch' },
  { id: 'dinner', label: '🍽️ Dinner' },
  { id: 'snack', label: '🍎 Snack' },
];

function guessDefaultMealType(): MealType {
  const hour = new Date().getHours();
  if (hour < 11) return 'breakfast';
  if (hour < 15) return 'lunch';
  if (hour < 21) return 'dinner';
  return 'snack';
}

export const ScanScreen: React.FC<ScanScreenProps> = ({
  selectedDate,
  account,
  llmSettings,
  onSaveMeal,
  onPhotoScanSuccess,
  onPhotoScanError,
  onOpenSettings,
}) => {
  const [mode, setMode] = useState<ScanMode>('photo');
  const [mealTitle, setMealTitle] = useState('Scanned Meal');
  const [mealType, setMealType] = useState<MealType>(guessDefaultMealType);
  const [photoUri, setPhotoUri] = useState<string | undefined>(undefined);
  const [items, setItems] = useState<ScannedFoodItem[]>([]);
  const [tokensUsed, setTokensUsed] = useState(0);
  const [draftSource, setDraftSource] = useState<MealSourceMethod>('photo');
  const [scanNotes, setScanNotes] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 0-token search state
  const [searchQuery, setSearchQuery] = useState('');
  const [onlineResults, setOnlineResults] = useState<NutritionPer100g[]>([]);
  const [searchingOnline, setSearchingOnline] = useState(false);

  // 0-token barcode state (manual + live native camera scanner on Android/iOS)
  const [barcodeInput, setBarcodeInput] = useState('');
  const [cameraBarcodeOpen, setCameraBarcodeOpen] = useState(false);
  const [cameraPerm, requestCameraPerm] = useCameraPermissions();

  const localResults = useMemo(() => searchLocalFoods(searchQuery, 10), [searchQuery]);
  const totals = useMemo(() => sumMealTotals(items), [items]);
  const hasApiKey = llmSettings.apiKey.trim().length > 0;
  const quota = useMemo(() => getUploadQuotaStatus(account), [account]);

  async function compressAndAnalyze(uri: string, fallbackBase64?: string | null) {
    if (!quota.allowed) {
      setErrorMsg(
        `You have reached your ${quota.limit}-photo AI upload limit. Use 0-Token Search or Barcode above to keep logging meals for free.`
      );
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    setScanNotes(null);
    setPhotoUri(uri);

    try {
      let base64 = fallbackBase64 ?? '';
      // Resize to 512px max width JPEG 0.72 to cut image token usage by ~75%
      if (Platform.OS !== 'web') {
        const manipulated = await ImageManipulator.manipulateAsync(
          uri,
          [{ resize: { width: 512 } }],
          { compress: 0.72, format: ImageManipulator.SaveFormat.JPEG, base64: true }
        );
        if (manipulated.base64) {
          base64 = manipulated.base64;
        }
      } else if (!base64 && uri.startsWith('data:')) {
        base64 = uri;
      }

      if (!base64 && llmSettings.apiKey.trim()) {
        throw new Error('Could not read image data. Please try selecting a JPEG or PNG photo.');
      }

      const result = await analyzeMealPhoto(base64, llmSettings);
      await persistNutritionCache();

      setMealTitle(result.mealTitle);
      setItems(result.items);
      setTokensUsed(result.tokensUsed);
      setDraftSource(result.usedDemoFallback ? 'demo' : 'photo');
      setScanNotes(
        result.notes ??
          `Analyzed via ${result.providerUsed} • ${result.tokensUsed} tokens • ${Math.round(
            result.groundedRatio * 100
          )}% USDA/OFF grounded`
      );

      if (!result.usedDemoFallback) {
        onPhotoScanSuccess({
          tokensUsed: result.tokensUsed,
          groundedRatio: result.groundedRatio,
          mealTitle: result.mealTitle,
          provider: llmSettings.provider,
          model: llmSettings.model,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to analyze photo.';
      setErrorMsg(msg);
      onPhotoScanError(msg, llmSettings.provider, llmSettings.model);
    } finally {
      setBusy(false);
    }
  }

  async function handlePickPhoto(fromCamera: boolean) {
    if (!quota.allowed) {
      setErrorMsg(
        `You have reached your ${quota.limit}-photo AI upload limit. Use 0-Token Search or Barcode above to keep logging meals for free.`
      );
      return;
    }
    setErrorMsg(null);
    try {
      if (fromCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setErrorMsg('Camera permission is required to snap a meal photo.');
          return;
        }
        const picked = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.7,
          base64: true,
        });
        if (!picked.canceled && picked.assets[0]) {
          await compressAndAnalyze(picked.assets[0].uri, picked.assets[0].base64);
        }
      } else {
        const picked = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.7,
          base64: true,
        });
        if (!picked.canceled && picked.assets[0]) {
          await compressAndAnalyze(picked.assets[0].uri, picked.assets[0].base64);
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not open image picker.');
    }
  }

  async function handleDemoScan() {
    setBusy(true);
    setErrorMsg(null);
    try {
      const demo = await buildOfflineDemoScan();
      setMealTitle(demo.mealTitle);
      setItems(demo.items);
      setTokensUsed(0);
      setDraftSource('demo');
      setPhotoUri(undefined);
      setScanNotes(demo.notes ?? null);
    } finally {
      setBusy(false);
    }
  }

  async function handleOnlineSearch() {
    const q = searchQuery.trim();
    if (!q) return;
    setSearchingOnline(true);
    setErrorMsg(null);
    try {
      const [usda, off] = await Promise.all([
        searchUsdaFdcApi(q, llmSettings.usdaApiKey, 5),
        searchOpenFoodFactsApi(q, 5),
      ]);
      setOnlineResults([...usda, ...off]);
      if (usda.length === 0 && off.length === 0) {
        setErrorMsg('No public USDA or Open Food Facts matches found for that query.');
      }
    } finally {
      setSearchingOnline(false);
    }
  }

  async function handleBarcodeLookup(overrideCode?: string) {
    const code = (overrideCode ?? barcodeInput).trim();
    if (!code) return;
    setCameraBarcodeOpen(false);
    setBusy(true);
    setErrorMsg(null);
    try {
      const found = await lookupBarcodeOpenFoodFacts(code);
      if (!found) {
        setErrorMsg(`Barcode "${code}" not found in Open Food Facts. Try 0-token Search instead.`);
        return;
      }
      await persistNutritionCache();
      addNutritionEntry(found, 100, 'barcode');
      setBarcodeInput('');
      setScanNotes(`Matched "${found.name}" via Open Food Facts (0 tokens)`);
    } finally {
      setBusy(false);
    }
  }

  async function handleOpenBarcodeCamera() {
    setErrorMsg(null);
    if (!cameraPerm?.granted) {
      const granted = await requestCameraPerm();
      if (!granted.granted) {
        setErrorMsg('Camera permission is required to scan barcodes.');
        return;
      }
    }
    setCameraBarcodeOpen(true);
  }

  function addNutritionEntry(
    entry: NutritionPer100g,
    defaultGrams = 100,
    source: MealSourceMethod = 'search'
  ) {
    const item = buildScannedFoodItem({
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: entry.name,
      grams: defaultGrams,
      per100g: entry,
      confidence: 0.98,
    });
    setItems((prev) => [...prev, item]);
    if (items.length === 0) {
      setDraftSource(source);
      if (mealTitle === 'Scanned Meal') {
        setMealTitle(entry.name);
      }
    }
  }

  function handleUpdateGrams(id: string, grams: number) {
    setItems((prev) => prev.map((it) => (it.id === id ? recalcItemGrams(it, grams) : it)));
  }

  function handleRemoveItem(id: string) {
    setItems((prev) => prev.filter((it) => it.id !== id));
  }

  function handleCommitMeal() {
    if (items.length === 0) return;
    const entry: MealEntry = {
      id: `meal-${Date.now()}`,
      date: selectedDate,
      timestamp: Date.now(),
      mealType,
      title: mealTitle.trim() || 'Meal',
      photoUri,
      items,
      totalCalories: totals.totalCalories,
      totalMacros: totals.totalMacros,
      tokensUsed,
      groundedRatio: totals.groundedRatio,
    };
    onSaveMeal(entry, draftSource);
    // Reset draft
    setItems([]);
    setPhotoUri(undefined);
    setMealTitle('Scanned Meal');
    setTokensUsed(0);
    setScanNotes(null);
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.scanBanner, SHADOW.card]}>
        <Text style={styles.screenTitle}>📸 Log a Meal</Text>
        <Text style={styles.screenSub}>
          1 photo + deterministic USDA & Open Food Facts grounding
        </Text>
      </View>

      {/* Mode Switcher */}
      <View style={styles.modeTabs}>
        {(
          [
            { id: 'photo', label: '1-Photo AI', icon: 'camera-outline' },
            { id: 'search', label: '0-Token Search', icon: 'search-outline' },
            { id: 'barcode', label: 'Barcode', icon: 'barcode-outline' },
          ] as const
        ).map((tab) => {
          const active = mode === tab.id;
          return (
            <Pressable
              key={tab.id}
              style={[styles.modeTab, active && styles.modeTabActive]}
              onPress={() => setMode(tab.id)}
            >
              <Ionicons
                name={tab.icon}
                size={16}
                color={active ? '#FFFFFF' : COLORS.textSecondary}
              />
              <Text style={[styles.modeTabText, active && styles.modeTabTextActive]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Mode 1: 1-Photo AI */}
      {mode === 'photo' && (
        <View style={[styles.card, SHADOW.card]}>
          {/* Per-user 5-upload quota pill */}
          <View
            style={[
              styles.quotaBanner,
              !quota.allowed
                ? styles.quotaBannerExhausted
                : quota.isUnlimited
                  ? styles.quotaBannerAdmin
                  : styles.quotaBannerOk,
            ]}
          >
            <Ionicons
              name={quota.isUnlimited ? 'shield-checkmark' : quota.allowed ? 'images' : 'lock-closed'}
              size={15}
              color={
                !quota.allowed
                  ? COLORS.danger
                  : quota.isUnlimited
                    ? COLORS.info
                    : COLORS.primaryDark
              }
            />
            <Text
              style={[
                styles.quotaBannerText,
                !quota.allowed
                  ? { color: COLORS.danger }
                  : quota.isUnlimited
                    ? { color: COLORS.info }
                    : { color: COLORS.primaryDark },
              ]}
            >
              {quota.isUnlimited
                ? `Admin Mode: Unlimited AI photo scans (${quota.used} used)`
                : quota.allowed
                  ? `Photo uploads left: ${quota.remaining} / ${quota.limit} (0-token search is unlimited)`
                  : `Upload limit reached (${quota.used}/${quota.limit}). Use 0-Token Search or Barcode above!`}
            </Text>
          </View>

          <View style={styles.providerRow}>
            <Text style={styles.providerLabel}>
              {hasApiKey
                ? `Engine: ${FREE_LLM_PROVIDERS[llmSettings.provider].label}`
                : 'No free LLM key set (Demo + 0-token USDA active)'}
            </Text>
            <Pressable onPress={onOpenSettings}>
              <Text style={styles.linkText}>{hasApiKey ? 'Change' : 'Add Free Key'}</Text>
            </Pressable>
          </View>

          {photoUri && (
            <Image source={{ uri: photoUri }} style={styles.previewImage} resizeMode="cover" />
          )}

          <View style={styles.photoActions}>
            <Pressable
              style={[
                styles.photoBtn,
                styles.photoBtnPrimary,
                (!quota.allowed || busy) && styles.disabledBtn,
              ]}
              onPress={() => handlePickPhoto(true)}
              disabled={busy || !quota.allowed}
            >
              <Ionicons name="camera" size={20} color="#FFFFFF" />
              <Text style={styles.photoBtnPrimaryText}>Take 1 Photo</Text>
            </Pressable>

            <Pressable
              style={[
                styles.photoBtn,
                styles.photoBtnSecondary,
                (!quota.allowed || busy) && styles.disabledBtn,
              ]}
              onPress={() => handlePickPhoto(false)}
              disabled={busy || !quota.allowed}
            >
              <Ionicons name="images-outline" size={20} color={COLORS.text} />
              <Text style={styles.photoBtnSecondaryText}>Upload Photo</Text>
            </Pressable>
          </View>

          <Pressable style={styles.demoBtn} onPress={handleDemoScan} disabled={busy}>
            <Ionicons name="sparkles-outline" size={16} color={COLORS.primaryDark} />
            <Text style={styles.demoBtnText}>
              Try Instant USDA-Grounded Demo Scan (0 tokens)
            </Text>
          </Pressable>
        </View>
      )}

      {/* Mode 2: 0-Token Public Search */}
      {mode === 'search' && (
        <View style={[styles.card, SHADOW.card]}>
          <Text style={styles.cardLabel}>
            Search bundled USDA + live USDA FDC & Open Food Facts (0 LLM tokens)
          </Text>
          <View style={styles.searchRow}>
            <TextInput
              style={styles.input}
              placeholder="e.g. grilled salmon, avocado, oats..."
              placeholderTextColor={COLORS.textMuted}
              value={searchQuery}
              onChangeText={(txt) => {
                setSearchQuery(txt);
                setOnlineResults([]);
              }}
              onSubmitEditing={handleOnlineSearch}
            />
            <Pressable
              style={styles.searchOnlineBtn}
              onPress={handleOnlineSearch}
              disabled={searchingOnline}
            >
              {searchingOnline ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.searchOnlineText}>Online</Text>
              )}
            </Pressable>
          </View>

          {(onlineResults.length > 0 ? onlineResults : localResults).map((entry, idx) => (
            <Pressable
              key={`${entry.name}-${idx}`}
              style={styles.searchResultRow}
              onPress={() => addNutritionEntry(entry, 100)}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.searchResultName} numberOfLines={1}>
                  {entry.name}
                </Text>
                <Text style={styles.searchResultSub}>
                  {entry.calories} kcal / 100g • P {entry.proteinG}g · C {entry.carbsG}g · F{' '}
                  {entry.fatG}g
                </Text>
              </View>
              <Ionicons name="add-circle" size={24} color={COLORS.primary} />
            </Pressable>
          ))}
        </View>
      )}

      {/* Mode 3: 0-Token Barcode (Native Camera + Manual UPC/EAN) */}
      {mode === 'barcode' && (
        <View style={[styles.card, SHADOW.card]}>
          <Text style={styles.cardLabel}>
            Scan a package barcode or type the UPC/EAN to fetch exact labels from Open Food Facts
            (0 tokens)
          </Text>

          {Platform.OS !== 'web' && (
            cameraBarcodeOpen ? (
              <View style={styles.barcodeCameraWrap}>
                <CameraView
                  style={styles.barcodeCamera}
                  facing="back"
                  barcodeScannerSettings={{
                    barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128'],
                  }}
                  onBarcodeScanned={(event) => {
                    if (event?.data && !busy) {
                      handleBarcodeLookup(event.data);
                    }
                  }}
                />
                <Pressable
                  style={styles.closeCameraBtn}
                  onPress={() => setCameraBarcodeOpen(false)}
                >
                  <Text style={styles.closeCameraText}>Close Camera</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                style={[styles.photoBtn, styles.photoBtnPrimary]}
                onPress={handleOpenBarcodeCamera}
                disabled={busy}
              >
                <Ionicons name="scan" size={20} color="#FFFFFF" />
                <Text style={styles.photoBtnPrimaryText}>Scan Barcode with Camera</Text>
              </Pressable>
            )
          )}

          <View style={styles.searchRow}>
            <TextInput
              style={styles.input}
              placeholder="e.g. 0016000275287"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="numeric"
              value={barcodeInput}
              onChangeText={setBarcodeInput}
              onSubmitEditing={() => handleBarcodeLookup()}
            />
            <Pressable
              style={styles.searchOnlineBtn}
              onPress={() => handleBarcodeLookup()}
              disabled={busy}
            >
              <Text style={styles.searchOnlineText}>Lookup</Text>
            </Pressable>
          </View>
        </View>
      )}

      {busy && (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={styles.loadingText}>
            Detecting items & grounding calories against USDA database...
          </Text>
        </View>
      )}

      {errorMsg && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      )}

      {scanNotes && (
        <View style={styles.noteBox}>
          <Ionicons name="checkmark-circle" size={16} color={COLORS.primaryDark} />
          <Text style={styles.noteText}>{scanNotes}</Text>
        </View>
      )}

      {/* Editable Meal Breakdown */}
      {items.length > 0 && (
        <View style={styles.breakdownSection}>
          <View style={styles.breakdownHeader}>
            <Text style={styles.breakdownTitle}>Meal Breakdown (Fine-tune grams)</Text>
            <Text style={styles.breakdownTotal}>{totals.totalCalories} kcal</Text>
          </View>

          <TextInput
            style={styles.titleInput}
            value={mealTitle}
            onChangeText={setMealTitle}
            placeholder="Meal name"
            placeholderTextColor={COLORS.textMuted}
          />

          <View style={styles.mealTypeRow}>
            {MEAL_TYPES.map((mt) => {
              const active = mealType === mt.id;
              return (
                <Pressable
                  key={mt.id}
                  style={[styles.mealTypeChip, active && styles.mealTypeChipActive]}
                  onPress={() => setMealType(mt.id)}
                >
                  <Text
                    style={[styles.mealTypeChipText, active && styles.mealTypeChipTextActive]}
                  >
                    {mt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {items.map((item) => (
            <FoodItemRow
              key={item.id}
              item={item}
              onChangeGrams={(g) => handleUpdateGrams(item.id, g)}
              onRemove={() => handleRemoveItem(item.id)}
            />
          ))}

          <View style={styles.summaryStrip}>
            <Text style={styles.summaryStripText}>
              Total: {totals.totalCalories} kcal • P {totals.totalMacros.proteinG}g · C{' '}
              {totals.totalMacros.carbsG}g · F {totals.totalMacros.fatG}g
            </Text>
            <Text style={styles.summaryStripSub}>
              {Math.round(totals.groundedRatio * 100)}% verified via USDA / Open Food Facts
            </Text>
          </View>

          <Pressable style={styles.saveBtn} onPress={handleCommitMeal}>
            <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
            <Text style={styles.saveBtnText}>
              Save {totals.totalCalories} kcal to Log
            </Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    padding: 16,
    paddingBottom: 36,
    gap: 12,
  },
  scanBanner: {
    backgroundColor: COLORS.coral,
    borderRadius: 22,
    padding: 16,
    gap: 3,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  screenSub: {
    fontSize: 12,
    color: '#FFEDD5',
    fontWeight: '700',
  },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 10,
  },
  modeTabActive: {
    backgroundColor: COLORS.indigoDark,
  },
  modeTabText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  modeTabTextActive: {
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  providerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  quotaBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  quotaBannerOk: {
    backgroundColor: COLORS.primarySoft,
  },
  quotaBannerAdmin: {
    backgroundColor: COLORS.infoSoft,
  },
  quotaBannerExhausted: {
    backgroundColor: COLORS.dangerSoft,
  },
  quotaBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  disabledBtn: {
    opacity: 0.45,
  },
  providerLabel: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  linkText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  previewImage: {
    width: '100%',
    height: 190,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSubtle,
  },
  barcodeCameraWrap: {
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#000000',
  },
  barcodeCamera: {
    width: '100%',
    height: 210,
  },
  closeCameraBtn: {
    backgroundColor: COLORS.text,
    paddingVertical: 10,
    alignItems: 'center',
  },
  closeCameraText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  photoActions: {
    flexDirection: 'row',
    gap: 10,
  },
  photoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 13,
    borderRadius: 12,
  },
  photoBtnPrimary: {
    backgroundColor: COLORS.coral,
  },
  photoBtnPrimaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  photoBtnSecondary: {
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  photoBtnSecondaryText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  demoBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  cardLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
  },
  searchOnlineBtn: {
    backgroundColor: COLORS.text,
    borderRadius: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchOnlineText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  searchResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 10,
  },
  searchResultName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  searchResultSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  loadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  loadingText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    flex: 1,
  },
  errorBox: {
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    fontSize: 13,
    color: COLORS.danger,
    fontWeight: '600',
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primarySoft,
    borderRadius: 12,
    padding: 10,
  },
  noteText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.primaryDark,
    fontWeight: '600',
  },
  breakdownSection: {
    marginTop: 4,
    gap: 10,
  },
  breakdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  breakdownTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  breakdownTotal: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.primary,
  },
  titleInput: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  mealTypeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  mealTypeChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  mealTypeChipActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  mealTypeChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  mealTypeChipTextActive: {
    color: COLORS.primaryDark,
  },
  summaryStrip: {
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  summaryStripText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  summaryStripSub: {
    fontSize: 11,
    color: COLORS.primaryDark,
    fontWeight: '600',
    marginTop: 2,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
});
