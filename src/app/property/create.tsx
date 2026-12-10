import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator, Image, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Text,
  TextInput,
  Button,
  useTheme,
  SegmentedButtons,
  Checkbox,
  HelperText,
  ProgressBar,
  IconButton,
  Chip,
} from 'react-native-paper';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import * as SecureStore from 'expo-secure-store';
import * as DocumentPicker from 'expo-document-picker';
import Toast from 'react-native-toast-message';
import { router } from 'expo-router';
import { useCreateProperty, useAddPropertyImage } from '@/api/properties';

const DRAFT_STORE_KEY = 'rentingabuja_property_creation_draft';

// Dynamic Zod Verification Schema matching MySQL Table Specifications
const propertySchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters'),
  description: z.string().min(15, 'Description must be at least 15 characters'),
  type: z.enum([
    'duplex',
    'bungalow',
    'apartment',
    'land',
    'commercial',
    'warehouse',
    'shop',
    'office space',
    'terrace',
    'flat',
  ]),
  purpose: z.enum(['sale', 'rent', 'shortlet']),
  price: z.string().refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
    message: 'Price must be a positive number',
  }),
  state: z.string().min(2, 'State is required'),
  city: z.string().min(2, 'City is required'),
  area: z.string().min(2, 'District area is required'),
  address: z.string().min(5, 'Full street address is required'),
  bedrooms: z.string().optional(),
  bathrooms: z.string().optional(),
  toilets: z.string().optional(),
});

type PropertyFormFields = z.infer<typeof propertySchema>;

const ABUJA_AREAS = ['Maitama', 'Wuse 2', 'Gwarinpa', 'Garki', 'Asokoro', 'Jabi'];
const AVAILABLE_FEATURES = [
  '24/7 Security',
  'Backup Generator',
  'Serviced',
  'Borehole',
  'Solar Power',
  'Gym',
];

export default function CreatePropertyScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(1);
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [selectedImages, setSelectedImages] = useState<
    { uri: string; name: string; type: string }[]
  >([]);
  const [loading, setLoading] = useState(false);

  const createPropertyMutation = useCreateProperty();
  const addImageMutation = useAddPropertyImage();

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    trigger,
    formState: { errors },
  } = useForm<PropertyFormFields>({
    resolver: zodResolver(propertySchema),
    defaultValues: {
      title: '',
      description: '',
      type: 'duplex',
      purpose: 'rent',
      price: '',
      state: 'FCT',
      city: 'Abuja',
      area: 'Maitama',
      address: '',
      bedrooms: '0',
      bathrooms: '0',
      toilets: '0',
    },
  });

  // Watch fields to auto-save drafts
  const formValues = watch();

  // Load draft from hardware SecureStore on Mount
  useEffect(() => {
    async function loadDraft() {
      try {
        const savedDraft = await SecureStore.getItemAsync(DRAFT_STORE_KEY);
        if (savedDraft) {
          const parsed = JSON.parse(savedDraft);
          // Restore form fields
          Object.keys(parsed.fields || {}).forEach((key) => {
            setValue(key as any, parsed.fields[key]);
          });
          if (parsed.features) {
            setSelectedFeatures(parsed.features);
          }
          if (parsed.images) {
            setSelectedImages(parsed.images);
          }
          if (parsed.step) {
            setStep(parsed.step);
          }
          Toast.show({
            type: 'info',
            text1: 'Draft Loaded',
            text2: 'Restored your previous listing draft.',
          });
        }
      } catch {
        // Fail silently
      }
    }
    loadDraft();
  }, [setValue]);

  // Save draft whenever form values or features update
  useEffect(() => {
    async function saveDraft() {
      try {
        const payload = {
          fields: formValues,
          features: selectedFeatures,
          images: selectedImages,
          step: step,
        };
        await SecureStore.setItemAsync(DRAFT_STORE_KEY, JSON.stringify(payload));
      } catch {
        // Fail silently
      }
    }
    saveDraft();
  }, [formValues, selectedFeatures, selectedImages, step]);

  const handleNextStep = async () => {
    let fieldsToValidate: (keyof PropertyFormFields)[] = [];
    if (step === 1) {
      fieldsToValidate = [
        'title',
        'description',
        'type',
        'purpose',
        'price',
        'bedrooms',
        'bathrooms',
        'toilets',
      ];
    } else if (step === 2) {
      fieldsToValidate = ['state', 'city', 'area', 'address'];
    }

    const isValid = await trigger(fieldsToValidate);
    if (isValid) {
      setStep(step + 1);
    } else {
      Toast.show({
        type: 'error',
        text1: 'Validation Error',
        text2: 'Please review and resolve form issues before continuing.',
      });
    }
  };

  const handlePrevStep = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleFeatureToggle = (feature: string) => {
    if (selectedFeatures.includes(feature)) {
      setSelectedFeatures(selectedFeatures.filter((f) => f !== feature));
    } else {
      setSelectedFeatures([...selectedFeatures, feature]);
    }
  };

  const handlePickImages = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'image/*',
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const picked = result.assets.map((asset) => {
          let filename = asset.name || 'property_image.jpg';
          const parts = filename.split('.');
          const ext = parts.length > 1 ? parts.pop()?.toLowerCase() : '';
          const validExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
          if (!ext || !validExtensions.includes(ext)) {
            const mimeExt = asset.mimeType?.split('/')[1] || 'jpg';
            filename = `${filename}.${mimeExt === 'jpeg' ? 'jpg' : mimeExt}`;
          }
          return {
            uri: asset.uri,
            name: filename,
            type: asset.mimeType || 'image/jpeg',
          };
        });
        setSelectedImages([...selectedImages, ...picked]);
      }
    } catch {
      Toast.show({
        type: 'error',
        text1: 'Picker Error',
        text2: 'Failed to browse files from device.',
      });
    }
  };

  const onSubmit = async (data: PropertyFormFields) => {
    setLoading(true);
    try {
      // Structure the data to match backend database schema properties
      const submitData = {
        title: data.title,
        description: data.description,
        type: data.type,
        purpose: data.purpose,
        price: Number(data.price),
        state: data.state,
        city: data.city,
        area: data.area,
        address: data.address,
        bedrooms: Number(data.bedrooms || 0),
        bathrooms: Number(data.bathrooms || 0),
        toilets: Number(data.toilets || 0),
        features: selectedFeatures,
        image_url: undefined,
      };

      const result = await createPropertyMutation.mutateAsync(submitData);
      const propertyId = result.property_id;

      let imageUploadFailed = false;
      if (propertyId && selectedImages.length > 0) {
        // Upload each selected image one by one
        for (const img of selectedImages) {
          try {
            const imageFile = {
              uri: img.uri,
              name: img.name,
              type: img.type,
            };
            await addImageMutation.mutateAsync({ propertyId, imageFile });
          } catch (imgErr) {
            console.error('Failed to upload image:', imgErr);
            imageUploadFailed = true;
          }
        }
      }

      // Clean draft upon successful upload
      await SecureStore.deleteItemAsync(DRAFT_STORE_KEY);

      if (imageUploadFailed) {
        Toast.show({
          type: 'info',
          text1: 'Listing Created with Warnings',
          text2: 'Your property was listed, but some images failed to upload.',
        });
      } else {
        Toast.show({
          type: 'success',
          text1: 'Listing Created',
          text2: 'Your property has been listed and is currently pending verification approval.',
        });
      }

      router.replace('/property/dashboard?referrer=profile');
    } catch (err: any) {
      Toast.show({
        type: 'error',
        text1: 'Listing Failed',
        text2: err?.response?.data?.message || 'An unexpected error occurred.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background, paddingBottom: insets.bottom },
      ]}
    >
      {/* Header Stepper and Progress Bar */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + 8,
            backgroundColor: theme.colors.elevation.level2,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <IconButton
            icon="chevron-left"
            size={24}
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace('/property/dashboard?referrer=profile');
              }
            }}
            style={{ margin: 0 }}
          />
          <Text variant="headlineSmall" style={styles.headerTitle}>
            Create Listing
          </Text>
        </View>
        <ProgressBar progress={step / 3} color={theme.colors.primary} style={styles.progressBar} />
        <View style={styles.stepperRow}>
          <Text
            variant="labelLarge"
            style={step === 1 ? styles.activeStepText : styles.inactiveStepText}
          >
            1. Details
          </Text>
          <Text
            variant="labelLarge"
            style={step === 2 ? styles.activeStepText : styles.inactiveStepText}
          >
            2. Location
          </Text>
          <Text
            variant="labelLarge"
            style={step === 3 ? styles.activeStepText : styles.inactiveStepText}
          >
            3. Extras
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Step 1: Details */}
        {step === 1 && (
          <View>
            <Text variant="titleMedium" style={styles.stepTitle}>
              Step 1: Listing Specifications
            </Text>

            <Controller
              control={control}
              name="title"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  label="Listing Title"
                  mode="outlined"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={!!errors.title}
                  style={styles.input}
                />
              )}
            />
            {errors.title && <HelperText type="error">{errors.title.message}</HelperText>}

            <Controller
              control={control}
              name="description"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  label="Description Details"
                  mode="outlined"
                  multiline
                  numberOfLines={4}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={!!errors.description}
                  style={styles.input}
                />
              )}
            />
            {errors.description && (
              <HelperText type="error">{errors.description.message}</HelperText>
            )}

            <Text variant="bodyLarge" style={styles.label}>
              Property Type
            </Text>
            <Controller
              control={control}
              name="type"
              render={({ field: { onChange, value } }) => (
                <View style={styles.chipsRow}>
                  {[
                    'duplex',
                    'bungalow',
                    'apartment',
                    'land',
                    'commercial',
                    'warehouse',
                    'shop',
                    'office space',
                    'terrace',
                    'flat',
                  ].map((t) => (
                    <Chip
                      key={t}
                      selected={value === t}
                      onPress={() => onChange(t)}
                      style={{ marginRight: 6, marginBottom: 6 }}
                      showSelectedOverlay
                    >
                      {t.charAt(0).toUpperCase() + t.slice(1)}
                    </Chip>
                  ))}
                </View>
              )}
            />

            <Text variant="bodyLarge" style={styles.label}>
              Purpose
            </Text>
            <Controller
              control={control}
              name="purpose"
              render={({ field: { onChange, value } }) => (
                <SegmentedButtons
                  value={value}
                  onValueChange={onChange}
                  buttons={[
                    { value: 'rent', label: 'For Rent' },
                    { value: 'sale', label: 'For Sale' },
                    { value: 'shortlet', label: 'Shortlet' },
                  ]}
                  style={styles.segmented}
                />
              )}
            />

            <Controller
              control={control}
              name="price"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  label="Price (₦)"
                  mode="outlined"
                  keyboardType="numeric"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={!!errors.price}
                  style={styles.input}
                />
              )}
            />
            {errors.price && <HelperText type="error">{errors.price.message}</HelperText>}

            <Text variant="bodyLarge" style={styles.label}>
              Rooms Specifications
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              <View style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="bedrooms"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      label="Bedrooms"
                      mode="outlined"
                      keyboardType="numeric"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                      error={!!errors.bedrooms}
                    />
                  )}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="bathrooms"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      label="Bathrooms"
                      mode="outlined"
                      keyboardType="numeric"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                      error={!!errors.bathrooms}
                    />
                  )}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="toilets"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      label="Toilets"
                      mode="outlined"
                      keyboardType="numeric"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                      error={!!errors.toilets}
                    />
                  )}
                />
              </View>
            </View>
          </View>
        )}

        {/* Step 2: Location */}
        {step === 2 && (
          <View>
            <Text variant="titleMedium" style={styles.stepTitle}>
              Step 2: Location Parameters
            </Text>

            <Controller
              control={control}
              name="state"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  label="State"
                  mode="outlined"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={!!errors.state}
                  style={styles.input}
                />
              )}
            />
            {errors.state && <HelperText type="error">{errors.state.message}</HelperText>}

            <Controller
              control={control}
              name="city"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  label="City"
                  mode="outlined"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={!!errors.city}
                  style={styles.input}
                />
              )}
            />
            {errors.city && <HelperText type="error">{errors.city.message}</HelperText>}

            <Text variant="bodyLarge" style={styles.label}>
              Abuja District Area
            </Text>
            <Controller
              control={control}
              name="area"
              render={({ field: { onChange, value } }) => (
                <View style={styles.chipsRow}>
                  {ABUJA_AREAS.map((a) => (
                    <Button
                      key={a}
                      mode={value === a ? 'contained' : 'outlined'}
                      onPress={() => onChange(a)}
                      style={styles.chipButton}
                    >
                      {a}
                    </Button>
                  ))}
                </View>
              )}
            />

            <Controller
              control={control}
              name="address"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  label="Street Address Details"
                  mode="outlined"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={!!errors.address}
                  style={styles.input}
                />
              )}
            />
            {errors.address && <HelperText type="error">{errors.address.message}</HelperText>}
          </View>
        )}

        {/* Step 3: Extras */}
        {step === 3 && (
          <View>
            <Text variant="titleMedium" style={styles.stepTitle}>
              Step 3: Features Checklist & Media Upload
            </Text>

            <Text variant="bodyLarge" style={styles.label}>
              Select Property Features
            </Text>
            <View style={styles.checkboxContainer}>
              {AVAILABLE_FEATURES.map((feature) => {
                const checked = selectedFeatures.includes(feature);
                return (
                  <Checkbox.Item
                    key={feature}
                    label={feature}
                    status={checked ? 'checked' : 'unchecked'}
                    onPress={() => handleFeatureToggle(feature)}
                  />
                );
              })}
            </View>

            <Text variant="bodyLarge" style={styles.label}>
              Property Gallery (Upload Photos)
            </Text>
            <View style={styles.galleryContainer}>
              {selectedImages.map((img, index) => (
                <View key={img.uri} style={styles.thumbnailWrapper}>
                  <Image source={{ uri: img.uri }} style={styles.thumbnail} />
                  <IconButton
                    icon="close-circle"
                    iconColor="#ff4444"
                    size={20}
                    style={styles.deleteThumbnailBtn}
                    onPress={() => setSelectedImages(selectedImages.filter((_, i) => i !== index))}
                  />
                </View>
              ))}

              <Pressable
                style={({ pressed }) => [
                  styles.uploaderBoxSquare,
                  pressed && { backgroundColor: 'rgba(128,128,128,0.1)' },
                ]}
                onPress={handlePickImages}
              >
                <IconButton icon="plus-circle-outline" size={28} iconColor={theme.colors.primary} />
                <Text
                  variant="labelSmall"
                  style={{ color: theme.colors.outline, textAlign: 'center', fontSize: 10 }}
                >
                  Add Photo
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Stepper Navigation Buttons */}
        <View style={styles.buttonRow}>
          {step > 1 && (
            <Button
              mode="outlined"
              onPress={handlePrevStep}
              style={[styles.navBtn, { marginRight: 8 }]}
            >
              Back
            </Button>
          )}

          {step < 3 ? (
            <Button mode="contained" onPress={handleNextStep} style={styles.navBtn}>
              Next Step
            </Button>
          ) : (
            <Button
              mode="contained"
              onPress={handleSubmit(onSubmit)}
              disabled={loading}
              style={[styles.navBtn, { backgroundColor: theme.colors.secondary }]}
            >
              {loading ? <ActivityIndicator size="small" color="#ffffff" /> : 'Publish Listing'}
            </Button>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerTitle: {
    fontWeight: 'bold',
    marginLeft: 8,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    marginBottom: 12,
  },
  stepperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  activeStepText: {
    fontWeight: 'bold',
    color: '#208AEF',
  },
  inactiveStepText: {
    color: 'gray',
  },
  scrollContent: {
    padding: 20,
  },
  stepTitle: {
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#208AEF',
  },
  input: {
    marginBottom: 8,
  },
  label: {
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  segmented: {
    marginBottom: 12,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  chipButton: {
    marginRight: 8,
    marginBottom: 8,
  },
  coordinateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  checkboxContainer: {
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'rgba(128,128,128,0.05)',
    marginBottom: 16,
  },
  galleryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
    marginTop: 8,
  },
  thumbnailWrapper: {
    position: 'relative',
    width: 90,
    height: 90,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#eaeaea',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  deleteThumbnailBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    margin: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
  uploaderBoxSquare: {
    width: 90,
    height: 90,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#ccc',
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  navBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 6,
  },
});
