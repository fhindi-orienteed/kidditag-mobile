import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../../src/context/LanguageContext';
import { useTheme, useThemedStyles } from '../../../src/context/ThemeContext';
import api, { unwrapData } from '../../../src/services/api';
import { Badge, InputField, PrimaryButton } from '../../../src/components/UI';
import { DatePickerField } from '../../../src/components/DatePickerField';
import { ScreenHeader } from '../../../src/components/ScreenHeader';
import { Radii, ThemeColors } from '../../../src/theme';
import type { ChildProfile } from '../../../src/types';

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const SEVERITY_OPTIONS = ['HIGH', 'MODERATE', 'MILD'] as const;

type DetailType =
  | 'bloodType'
  | 'languages'
  | 'allergies'
  | 'conditions'
  | 'emergencyInstructions';

const ALL_DETAIL_TYPES: DetailType[] = [
  'bloodType',
  'languages',
  'allergies',
  'conditions',
  'emergencyInstructions',
];

export default function EditChildScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const childId = Number(id);
  const router = useRouter();
  const { t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Basic details (always visible)
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female'>('Male');

  // Optional details (visible only if present or added)
  const [bloodType, setBloodType] = useState('');
  const [languages, setLanguages] = useState('');
  const [allergySeverity, setAllergySeverity] = useState<'HIGH' | 'MODERATE' | 'MILD'>('HIGH');
  const [allergies, setAllergies] = useState('');
  const [conditions, setConditions] = useState('');
  const [emergencyInstructions, setEmergencyInstructions] = useState('');
  const [medicalInfo, setMedicalInfo] = useState('');
  const [visibleSections, setVisibleSections] = useState<DetailType[]>([]);

  // Add / Edit Detail Modal state
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedDetailType, setSelectedDetailType] = useState<DetailType | null>(null);
  const [draftValue, setDraftValue] = useState('');
  const [draftSeverity, setDraftSeverity] = useState<'HIGH' | 'MODERATE' | 'MILD'>('HIGH');
  const [savingDetail, setSavingDetail] = useState(false);

  const getDetailLabel = (type: DetailType): string => {
    switch (type) {
      case 'bloodType':
        return t('bloodTypeLabel');
      case 'languages':
        return t('spokenLanguages');
      case 'allergies':
        return t('knownAllergies');
      case 'conditions':
        return t('medicalConditions');
      case 'emergencyInstructions':
        return t('medicalProtocol');
    }
  };

  const getDetailDescription = (type: DetailType): string => {
    switch (type) {
      case 'bloodType':
        return 'Emergency blood group (e.g. A+, O-)';
      case 'languages':
        return 'Languages the child understands or speaks';
      case 'allergies':
        return 'Food, medicine, or environmental allergies';
      case 'conditions':
        return 'Ongoing health or medical conditions';
      case 'emergencyInstructions':
        return 'Key steps or medication notes for responders';
    }
  };

  const getDetailIcon = (type: DetailType): keyof typeof Ionicons.glyphMap => {
    switch (type) {
      case 'bloodType':
        return 'water-outline';
      case 'languages':
        return 'language-outline';
      case 'allergies':
        return 'warning-outline';
      case 'conditions':
        return 'medkit-outline';
      case 'emergencyInstructions':
        return 'document-text-outline';
    }
  };

  const loadChild = useCallback(async () => {
    if (!childId || Number.isNaN(childId)) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/children');
      const list = unwrapData<ChildProfile[]>(res);
      const found = Array.isArray(list) ? list.find((c) => c.id === childId) || null : null;
      if (found) {
        const parts = (found.name || '').trim().split(/\s+/);
        setFirstName(found.firstName || parts[0] || '');
        setLastName(found.lastName || parts.slice(1).join(' ') || '');
        setDateOfBirth(found.dateOfBirth ? found.dateOfBirth.slice(0, 10) : '');
        setGender(found.gender?.toLowerCase() === 'female' ? 'Female' : 'Male');

        const bt = (found.bloodType || '').trim();
        const lang = (found.languages || '').trim();
        const alg = (found.allergies || '').trim();
        const cond = (found.conditions || '').trim();
        const proto = (found.emergencyInstructions || found.medicalInfo || '').trim();

        setBloodType(bt);
        setLanguages(lang);
        const sev = (found.allergySeverity || 'HIGH').toUpperCase();
        setAllergySeverity(sev === 'MODERATE' || sev === 'MILD' ? sev : 'HIGH');
        setAllergies(alg);
        setConditions(cond);
        setEmergencyInstructions(proto);
        setMedicalInfo(found.medicalInfo || '');

        const initialSections: DetailType[] = [];
        if (bt) initialSections.push('bloodType');
        if (lang) initialSections.push('languages');
        if (alg) initialSections.push('allergies');
        if (cond) initialSections.push('conditions');
        if (proto) initialSections.push('emergencyInstructions');
        setVisibleSections(initialSections);
      }
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  }, [childId]);

  useEffect(() => {
    loadChild();
  }, [loadChild]);

  const buildPayload = (overrides?: Partial<{
    bloodType: string;
    languages: string;
    allergies: string;
    allergySeverity: 'HIGH' | 'MODERATE' | 'MILD';
    conditions: string;
    emergencyInstructions: string;
    medicalInfo: string;
  }>) => {
    const nextBloodType = overrides?.bloodType !== undefined ? overrides.bloodType : bloodType;
    const nextLanguages = overrides?.languages !== undefined ? overrides.languages : languages;
    const nextAllergies = overrides?.allergies !== undefined ? overrides.allergies : allergies;
    const nextSeverity =
      overrides?.allergySeverity !== undefined ? overrides.allergySeverity : allergySeverity;
    const nextConditions = overrides?.conditions !== undefined ? overrides.conditions : conditions;
    const nextEmergency =
      overrides?.emergencyInstructions !== undefined
        ? overrides.emergencyInstructions
        : emergencyInstructions;
    const nextMedicalInfo =
      overrides?.medicalInfo !== undefined ? overrides.medicalInfo : medicalInfo;

    return {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      name: `${firstName.trim()} ${lastName.trim()}`.trim(),
      dateOfBirth: dateOfBirth.trim(),
      gender,
      bloodType: nextBloodType.trim(),
      languages: nextLanguages.trim(),
      allergySeverity: nextAllergies.trim() ? nextSeverity : undefined,
      allergies: nextAllergies.trim(),
      conditions: nextConditions.trim(),
      emergencyInstructions: nextEmergency.trim(),
      medicalInfo: nextMedicalInfo.trim(),
    };
  };

  const getDetailValue = (type: DetailType): string => {
    switch (type) {
      case 'bloodType':
        return bloodType;
      case 'languages':
        return languages;
      case 'allergies':
        return allergies;
      case 'conditions':
        return conditions;
      case 'emergencyInstructions':
        return emergencyInstructions;
    }
  };

  const handleSave = async () => {
    if (!firstName.trim() || !dateOfBirth.trim()) {
      Alert.alert(t('error'), `${t('firstName')} & ${t('dob')}`);
      return;
    }
    setSaving(true);
    try {
      await api.put(`/children/${childId}`, buildPayload());
      router.back();
    } catch (err: any) {
      Alert.alert(t('error'), err.message || 'Could not update child profile.');
    } finally {
      setSaving(false);
    }
  };

  const availableDetailTypes = ALL_DETAIL_TYPES.filter((type) => !visibleSections.includes(type));

  const openAddDetailModal = () => {
    if (availableDetailTypes.length === 0) return;
    setModalMode('add');
    setSelectedDetailType(availableDetailTypes[0]);
    setDropdownOpen(false);
    setDraftValue('');
    setDraftSeverity('HIGH');
    setAddModalVisible(true);
  };

  const openEditDetailModal = (type: DetailType) => {
    setModalMode('edit');
    setSelectedDetailType(type);
    setDropdownOpen(false);
    setDraftValue(getDetailValue(type));
    setDraftSeverity(allergySeverity);
    setAddModalVisible(true);
  };

  const handleSelectDetailType = (type: DetailType) => {
    setSelectedDetailType(type);
    setDropdownOpen(false);
    setDraftValue('');
    setDraftSeverity('HIGH');
  };

  const handleDeleteDetail = async () => {
    if (!selectedDetailType) return;
    const type = selectedDetailType;
    const overrides: Parameters<typeof buildPayload>[0] = {};

    if (type === 'bloodType') overrides.bloodType = '';
    if (type === 'languages') overrides.languages = '';
    if (type === 'allergies') overrides.allergies = '';
    if (type === 'conditions') overrides.conditions = '';
    if (type === 'emergencyInstructions') {
      overrides.emergencyInstructions = '';
      overrides.medicalInfo = '';
    }

    if (firstName.trim() && dateOfBirth.trim()) {
      setSavingDetail(true);
      try {
        await api.put(`/children/${childId}`, buildPayload(overrides));
      } catch (err: any) {
        Alert.alert(t('error'), err.message || 'Could not delete detail.');
        setSavingDetail(false);
        return;
      } finally {
        setSavingDetail(false);
      }
    }

    setVisibleSections((prev) => prev.filter((s) => s !== type));
    if (type === 'bloodType') setBloodType('');
    if (type === 'languages') setLanguages('');
    if (type === 'allergies') setAllergies('');
    if (type === 'conditions') setConditions('');
    if (type === 'emergencyInstructions') {
      setEmergencyInstructions('');
      setMedicalInfo('');
    }
    setAddModalVisible(false);
  };

  const handleSaveNewDetail = async () => {
    if (!selectedDetailType) return;
    const trimmed = draftValue.trim();
    if (!trimmed) {
      Alert.alert(t('error'), getDetailLabel(selectedDetailType));
      return;
    }

    const overrides: Parameters<typeof buildPayload>[0] = {};
    if (selectedDetailType === 'bloodType') {
      setBloodType(trimmed);
      overrides.bloodType = trimmed;
    } else if (selectedDetailType === 'languages') {
      setLanguages(trimmed);
      overrides.languages = trimmed;
    } else if (selectedDetailType === 'allergies') {
      setAllergies(trimmed);
      setAllergySeverity(draftSeverity);
      overrides.allergies = trimmed;
      overrides.allergySeverity = draftSeverity;
    } else if (selectedDetailType === 'conditions') {
      setConditions(trimmed);
      overrides.conditions = trimmed;
    } else if (selectedDetailType === 'emergencyInstructions') {
      setEmergencyInstructions(trimmed);
      overrides.emergencyInstructions = trimmed;
    }

    setVisibleSections((prev) =>
      prev.includes(selectedDetailType) ? prev : [...prev, selectedDetailType]
    );

    if (firstName.trim() && dateOfBirth.trim()) {
      setSavingDetail(true);
      try {
        await api.put(`/children/${childId}`, buildPayload(overrides));
      } catch (err: any) {
        Alert.alert(t('error'), err.message || 'Could not save detail.');
        setSavingDetail(false);
        return;
      } finally {
        setSavingDetail(false);
      }
    }

    setAddModalVisible(false);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={t('editChildProfile')}
        showBack
        rightAction={
          availableDetailTypes.length > 0
            ? {
                icon: 'add',
                onPress: openAddDetailModal,
                accessibilityLabel: 'Add detail',
              }
            : undefined
        }
      />

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            {/* Basic Details (always available) */}
            <View style={styles.twoColRow}>
              <View style={styles.colItem}>
                <InputField
                  label={`${t('firstName')} *`}
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="e.g. Maya"
                />
              </View>
              <View style={styles.colItem}>
                <InputField
                  label={t('lastName')}
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder="e.g. Sinclair"
                />
              </View>
            </View>

            <View style={styles.twoColRow}>
              <View style={styles.colItem}>
                <DatePickerField
                  label={`${t('dob')} *`}
                  value={dateOfBirth}
                  onChange={setDateOfBirth}
                  placeholder="YYYY-MM-DD"
                />
              </View>
              <View style={styles.colItem}>
                <Text style={styles.fieldGroupLabel}>{t('genderLabel')}</Text>
                <View style={styles.optionRow}>
                  {(['Male', 'Female'] as const).map((g) => (
                    <TouchableOpacity
                      key={g}
                      onPress={() => setGender(g)}
                      style={[styles.genderChip, gender === g && styles.optionChipActive]}
                    >
                      <Text
                        style={[
                          styles.optionChipText,
                          gender === g && styles.optionChipTextActive,
                        ]}
                        numberOfLines={1}
                      >
                        {g === 'Male' ? t('male') : t('female')}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>

            {/* Optional Details (read-only list; tap to edit or delete in modal) */}
            {visibleSections.length > 0 ? (
              <View style={styles.detailsListWrap}>
                <Text style={styles.detailsSectionHeading}>{t('medicalHealthInfo')}</Text>
                <View style={styles.detailsCard}>
                  {visibleSections.map((type, idx) => {
                    const value = getDetailValue(type);
                    const severityLabel =
                      allergySeverity === 'MILD'
                        ? t('severityMild')
                        : allergySeverity === 'MODERATE'
                          ? t('severityModerate')
                          : t('severityHigh');
                    const severityTone =
                      allergySeverity === 'MILD'
                        ? 'green'
                        : allergySeverity === 'MODERATE'
                          ? 'amber'
                          : 'red';

                    return (
                      <TouchableOpacity
                        key={type}
                        activeOpacity={0.75}
                        onPress={() => openEditDetailModal(type)}
                        style={[
                          styles.detailRow,
                          idx < visibleSections.length - 1 && styles.detailRowBorder,
                        ]}
                      >
                        <View style={styles.dropdownIconBox}>
                          <Ionicons name={getDetailIcon(type)} size={18} color={colors.primary} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <View style={styles.detailRowHeader}>
                            <Text style={styles.detailRowLabel}>{getDetailLabel(type)}</Text>
                            {type === 'allergies' ? (
                              <Badge label={severityLabel} tone={severityTone} />
                            ) : null}
                          </View>
                          <Text style={styles.detailRowValue}>{value}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}

            <PrimaryButton
              title={t('saveChanges')}
              onPress={handleSave}
              loading={saving}
              style={{ marginTop: 12 }}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {/* Add More Details Modal */}
      <Modal
        visible={addModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!savingDetail) setAddModalVisible(false);
        }}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => {
            if (!savingDetail) {
              if (dropdownOpen) {
                setDropdownOpen(false);
              } else {
                setAddModalVisible(false);
              }
            }
          }}
        >
          <Pressable
            style={styles.modalCard}
            onPress={(e) => {
              e.stopPropagation();
              if (dropdownOpen) setDropdownOpen(false);
            }}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {modalMode === 'edit' && selectedDetailType
                  ? getDetailLabel(selectedDetailType)
                  : 'Add Detail'}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  if (!savingDetail) setAddModalVisible(false);
                }}
              >
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              {modalMode === 'add' ? (
                <>
                  <Text style={styles.fieldGroupLabel}>Select Type</Text>
                  <View style={styles.dropdownWrap}>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => setDropdownOpen((prev) => !prev)}
                      style={[styles.dropdownTrigger, dropdownOpen && styles.dropdownTriggerOpen]}
                    >
                      {selectedDetailType ? (
                        <View style={styles.dropdownRowContent}>
                          <View style={styles.dropdownIconBox}>
                            <Ionicons
                              name={getDetailIcon(selectedDetailType)}
                              size={18}
                              color={colors.primary}
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.dropdownTitle} numberOfLines={1}>
                              {getDetailLabel(selectedDetailType)}
                            </Text>
                            <Text style={styles.dropdownDesc} numberOfLines={1}>
                              {getDetailDescription(selectedDetailType)}
                            </Text>
                          </View>
                        </View>
                      ) : (
                        <Text style={styles.dropdownPlaceholder}>Choose a detail type</Text>
                      )}
                      <Ionicons
                        name={dropdownOpen ? 'chevron-up' : 'chevron-down'}
                        size={18}
                        color={colors.textMuted}
                      />
                    </TouchableOpacity>

                    {dropdownOpen ? (
                      <View style={styles.dropdownMenu}>
                        <ScrollView
                          nestedScrollEnabled
                          keyboardShouldPersistTaps="handled"
                          showsVerticalScrollIndicator={false}
                        >
                          {availableDetailTypes.map((type, idx) => {
                            const active = selectedDetailType === type;
                            return (
                              <TouchableOpacity
                                key={type}
                                activeOpacity={0.75}
                                onPress={() => handleSelectDetailType(type)}
                                style={[
                                  styles.dropdownOption,
                                  idx < availableDetailTypes.length - 1 &&
                                    styles.dropdownOptionBorder,
                                  active && styles.dropdownOptionActive,
                                ]}
                              >
                                <View
                                  style={[
                                    styles.dropdownIconBox,
                                    active && styles.dropdownIconBoxActive,
                                  ]}
                                >
                                  <Ionicons
                                    name={getDetailIcon(type)}
                                    size={18}
                                    color={active ? colors.primary : colors.textMuted}
                                  />
                                </View>
                                <View style={{ flex: 1 }}>
                                  <Text
                                    style={[
                                      styles.dropdownTitle,
                                      active && styles.optionChipTextActive,
                                    ]}
                                  >
                                    {getDetailLabel(type)}
                                  </Text>
                                  <Text style={styles.dropdownDesc} numberOfLines={1}>
                                    {getDetailDescription(type)}
                                  </Text>
                                </View>
                                {active ? (
                                  <Ionicons
                                    name="checkmark-circle"
                                    size={19}
                                    color={colors.primary}
                                  />
                                ) : null}
                              </TouchableOpacity>
                            );
                          })}
                        </ScrollView>
                      </View>
                    ) : null}
                  </View>
                </>
              ) : null}

              <View style={styles.modalFieldSection}>
                {selectedDetailType === 'bloodType' ? (
                  <>
                    <Text style={styles.fieldGroupLabel}>{t('bloodTypeLabel')}</Text>
                    <View style={styles.bloodTypeGrid}>
                      {BLOOD_TYPES.map((bt) => (
                        <TouchableOpacity
                          key={bt}
                          onPress={() => setDraftValue(bt)}
                          style={[styles.bloodChip, draftValue === bt && styles.optionChipActive]}
                        >
                          <Text
                            style={[
                              styles.optionChipText,
                              draftValue === bt && styles.optionChipTextActive,
                            ]}
                          >
                            {bt}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </>
                ) : null}

                {selectedDetailType === 'languages' ? (
                  <InputField
                    label={t('spokenLanguages')}
                    value={draftValue}
                    onChangeText={setDraftValue}
                    placeholder="e.g. English, Spanish"
                  />
                ) : null}

                {selectedDetailType === 'allergies' ? (
                  <>
                    <Text style={styles.fieldGroupLabel}>{t('allergySeverityLabel')}</Text>
                    <View style={styles.optionRow}>
                      {SEVERITY_OPTIONS.map((sev) => {
                        const label =
                          sev === 'MILD'
                            ? t('severityMild')
                            : sev === 'MODERATE'
                              ? t('severityModerate')
                              : t('severityHigh');
                        return (
                          <TouchableOpacity
                            key={sev}
                            onPress={() => setDraftSeverity(sev)}
                            style={[
                              styles.optionChip,
                              draftSeverity === sev && styles.optionChipActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.optionChipText,
                                draftSeverity === sev && styles.optionChipTextActive,
                              ]}
                              numberOfLines={1}
                            >
                              {label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                    <InputField
                      label={t('knownAllergies')}
                      value={draftValue}
                      onChangeText={setDraftValue}
                      multiline
                      placeholder="e.g. Peanut allergy, dairy..."
                    />
                  </>
                ) : null}

                {selectedDetailType === 'conditions' ? (
                  <InputField
                    label={t('medicalConditions')}
                    value={draftValue}
                    onChangeText={setDraftValue}
                    multiline
                    placeholder="e.g. Asthma, Type 1 Diabetes..."
                  />
                ) : null}

                {selectedDetailType === 'emergencyInstructions' ? (
                  <InputField
                    label={t('medicalProtocol')}
                    value={draftValue}
                    onChangeText={setDraftValue}
                    multiline
                    placeholder="e.g. EpiPen in outer backpack pocket..."
                  />
                ) : null}
              </View>

              <View style={styles.modalActionsRow}>
                {modalMode === 'edit' ? (
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handleDeleteDetail}
                    disabled={savingDetail}
                    style={styles.deleteDetailBtn}
                    accessibilityLabel={t('delete')}
                  >
                    <Ionicons name="trash-outline" size={20} color={colors.danger} />
                  </TouchableOpacity>
                ) : null}
                <PrimaryButton
                  title={t('save')}
                  onPress={handleSaveNewDetail}
                  loading={savingDetail}
                  disabled={!selectedDetailType || !draftValue.trim()}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  container: { flex: 1, backgroundColor: colors.bg },
  centered: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  body: { padding: 20, paddingBottom: 40 },
  twoColRow: {
    flexDirection: 'row' as const,
    gap: 10,
    alignItems: 'flex-start' as const,
  },
  colItem: { flex: 1 },
  detailsListWrap: {
    marginTop: 6,
    marginBottom: 8,
  },
  detailsSectionHeading: {
    fontSize: 14,
    fontWeight: '800' as const,
    color: colors.text,
    marginBottom: 8,
  },
  detailsCard: {
    backgroundColor: colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden' as const,
  },
  detailRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  detailRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  detailRowHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  detailRowLabel: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: colors.textMuted,
  },
  detailRowValue: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.text,
    marginTop: 3,
    lineHeight: 20,
  },
  modalActionsRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    marginTop: 8,
  },
  deleteDetailBtn: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  fieldGroupLabel: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 6,
  },
  optionRow: { flexDirection: 'row' as const, gap: 8, marginBottom: 14 },
  optionChip: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center' as const,
  },
  genderChip: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  optionChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  optionChipText: { fontSize: 13, fontWeight: '600' as const, color: colors.textBody },
  optionChipTextActive: { color: colors.primary, fontWeight: '700' as const },
  bloodTypeGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
    marginBottom: 14,
  },
  bloodChip: {
    width: '22.5%' as const,
    paddingVertical: 9,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center' as const,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 6, 28, 0.55)',
    justifyContent: 'flex-start' as const,
    paddingTop: 96,
    paddingHorizontal: 20,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'visible' as const,
  },
  modalHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  modalTitle: { fontSize: 17, fontWeight: '800' as const, color: colors.text },
  modalBody: { padding: 18 },
  dropdownWrap: {
    position: 'relative' as const,
    zIndex: 30,
    marginBottom: 16,
  },
  dropdownTrigger: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  dropdownTriggerOpen: {
    borderColor: colors.primary,
  },
  dropdownRowContent: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
  },
  dropdownIconBox: {
    width: 34,
    height: 34,
    borderRadius: Radii.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  dropdownIconBoxActive: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  dropdownTitle: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: colors.text,
  },
  dropdownDesc: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 1,
  },
  dropdownPlaceholder: {
    fontSize: 14,
    color: colors.textLight,
  },
  dropdownMenu: {
    position: 'absolute' as const,
    top: '100%' as const,
    left: 0,
    right: 0,
    marginTop: 6,
    maxHeight: 240,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden' as const,
    zIndex: 40,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
  },
  dropdownOption: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  dropdownOptionBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  dropdownOptionActive: {
    backgroundColor: colors.primarySoft,
  },
  modalFieldSection: {
    minHeight: 165,
    marginTop: 4,
  },
});
