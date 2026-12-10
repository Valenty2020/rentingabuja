import { useCreateService } from '@/api/services';
import { zodResolver } from '@hookform/resolvers/zod';
import * as DocumentPicker from 'expo-document-picker';
import { router, useLocalSearchParams } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button, HelperText, IconButton, Text, TextInput, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import * as z from 'zod';

const SERVICE_DRAFT_KEY = 'rentingabuja_service_creation_draft';

// Verification schema matching database services table
const serviceSchema = z.object({
  title: z.string().min(5, 'Service title must be at least 5 characters'),
  description: z.string().min(15, 'Service description must be at least 15 characters'),
  category_id: z.string().min(1, 'Please select a service category'),
  price_range: z.string().min(3, 'Price starting range is required (e.g. ₦5,000 - ₦15,000)'),
  location: z.string().min(3, 'Service district area is required (e.g. Maitama, Abuja)'),
});

type ServiceFormFields = z.infer<typeof serviceSchema>;

const CORE_CATEGORIES = [
  { id: '1', name: 'Plumbing' },
  { id: '2', name: 'Electrical' },
  { id: '3', name: 'Cleaning' },
  { id: '4', name: 'Interior design' },
  { id: '5', name: 'AC Technicians' },
  { id: '6', name: 'Movers' },
  { id: '7', name: 'Security services' },
  { id: '8', name: 'Painters' },
  { id: '9', name: 'Carpenters' },
  { id: '10', name: 'Facility managers' },
  { id: '11', name: 'CCTV installers' },
  { id: '12', name: 'Laundry' },
  { id: '13', name: 'Car hire' },
  { id: '14', name: 'Borehole drilling' },
  { id: '15', name: 'Towing services' },
  { id: '16', name: 'Sewage disposal' },
  { id: '17', name: 'Car mechanics' },
  { id: '18', name: 'Generator Repair' },
];

export default function CreateServiceScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(false);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const createMutation = useCreateService();
  const { referrer } = useLocalSearchParams();

  const [selectedImages, setSelectedImages] = useState<
    { uri: string; name: string; type: string }[]
  >([]);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ServiceFormFields>({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      title: '',
      description: '',
      category_id: '1',
      price_range: '',
      location: 'Maitama, Abuja',
    },
  });

  const formValues = watch();

  // Load draft from SecureStore on mount
  useEffect(() => {
    async function loadDraft() {
      try {
        const savedDraft = await SecureStore.getItemAsync(SERVICE_DRAFT_KEY);
        if (savedDraft) {
          const parsed = JSON.parse(savedDraft);
          Object.keys(parsed.fields || parsed || {}).forEach((key) => {
            if (key !== 'imageFiles' && key !== 'fields' && key !== 'images') {
              setValue(key as any, (parsed.fields || parsed)[key]);
            }
          });
          const restoredImages = parsed.images || parsed.imageFiles;
          if (restoredImages && Array.isArray(restoredImages)) {
            setSelectedImages(restoredImages);
          }
          Toast.show({
            type: 'info',
            text1: 'Service Draft Restored',
            text2: 'Restored your unsaved service listing details.',
          });
        }
      } catch {
        // Fail silently
      }
    }
    loadDraft();
  }, [setValue]);

  // Auto-save draft on form value changes
  useEffect(() => {
    async function saveDraft() {
      try {
        const payload = {
          fields: formValues,
          images: selectedImages,
        };
        await SecureStore.setItemAsync(SERVICE_DRAFT_KEY, JSON.stringify(payload));
      } catch {
        // Fail silently
      }
    }
    saveDraft();
  }, [formValues, selectedImages]);

  const handlePickImages = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'image/*',
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const picked = result.assets.map((asset) => {
          let filename = asset.name || 'service_image.jpg';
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

  const onSubmit = async (data: ServiceFormFields) => {
    setLoading(true);
    try {
      const submitData: any = {
        title: data.title,
        description: data.description,
        category_id: Number(data.category_id),
        price_range: data.price_range,
        location: data.location,
      };

      if (selectedImages.length > 0) {
        submitData.imageFiles = selectedImages.map((img) => ({
          uri: img.uri,
          name: img.name,
          type: img.type,
        }));
      }

      await createMutation.mutateAsync(submitData);

      // Clear draft upon successful insertion
      await SecureStore.deleteItemAsync(SERVICE_DRAFT_KEY);

      Toast.show({
        type: 'success',
        text1: 'Service Published!',
        text2: 'Your professional service is now listed on the marketplace feed!',
      });
      router.replace('/(tabs)/services');
    } catch (err: any) {
      Toast.show({
        type: 'error',
        text1: 'Creation Failed',
        text2: err?.response?.data?.message || 'Failed to list service.',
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
      {/* Header bar with Back button and Title */}
      <View
        style={[
          styles.headerBar,
          {
            paddingTop: insets.top + 8,
            backgroundColor: theme.colors.elevation.level2,
          },
        ]}
      >
        <IconButton
          icon="chevron-left"
          size={24}
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else if (referrer === 'services') {
              router.replace('/(tabs)/services');
            } else {
              router.replace('/(tabs)/profile');
            }
          }}
          style={{ margin: 0 }}
        />
        <Text variant="titleLarge" style={{ fontWeight: 'bold', marginLeft: 8 }}>
          Create Service Profile
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.introHeader}>
          <Text variant="bodyMedium" style={{ color: theme.colors.outline }}>
            List your professional skills and start receiving bookings from Abuja clients today.
          </Text>
        </View>

        <View style={styles.formContainer}>
          <Controller
            control={control}
            name="title"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                label="Professional Service Title"
                mode="outlined"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                error={!!errors.title}
                style={styles.input}
                placeholder="e.g. Expert AC Installer and Gas Refiller"
              />
            )}
          />
          {errors.title && <HelperText type="error">{errors.title.message}</HelperText>}

          <Controller
            control={control}
            name="description"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                label="Describe Your Services & Experience"
                mode="outlined"
                multiline
                numberOfLines={4}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                error={!!errors.description}
                style={styles.input}
                placeholder="e.g. I have 8 years experience fixing ACs and washing filters in Garki..."
              />
            )}
          />
          {errors.description && <HelperText type="error">{errors.description.message}</HelperText>}

          <Text variant="bodyLarge" style={styles.label}>
            Select Core Skill Category
          </Text>
          <Controller
            control={control}
            name="category_id"
            render={({ field: { onChange, value } }) => {
              const visibleCategories = showAllCategories
                ? CORE_CATEGORIES
                : CORE_CATEGORIES.slice(0, 3);
              return (
                <View style={styles.categoriesRow}>
                  {visibleCategories.map((c) => (
                    <Button
                      key={c.id}
                      mode={value === c.id ? 'contained' : 'outlined'}
                      onPress={() => onChange(c.id)}
                      style={styles.categoryBtn}
                      labelStyle={{ fontSize: 11 }}
                    >
                      {c.name}
                    </Button>
                  ))}
                  {!showAllCategories && (
                    <Pressable
                      onPress={() => setShowAllCategories(true)}
                      style={{ justifyContent: 'center', marginLeft: 4, marginBottom: 8 }}
                    >
                      <Text
                        style={{ color: theme.colors.primary, fontWeight: 'bold', fontSize: 12 }}
                      >
                        + See More
                      </Text>
                    </Pressable>
                  )}
                  {showAllCategories && (
                    <Pressable
                      onPress={() => setShowAllCategories(false)}
                      style={{ justifyContent: 'center', marginLeft: 4, marginBottom: 8 }}
                    >
                      <Text
                        style={{ color: theme.colors.primary, fontWeight: 'bold', fontSize: 12 }}
                      >
                        - See Less
                      </Text>
                    </Pressable>
                  )}
                </View>
              );
            }}
          />

          <Controller
            control={control}
            name="price_range"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                label="Pricing Details (e.g. ₦5,000 / job)"
                mode="outlined"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                error={!!errors.price_range}
                style={styles.input}
              />
            )}
          />
          {errors.price_range && <HelperText type="error">{errors.price_range.message}</HelperText>}

          <Controller
            control={control}
            name="location"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                label="Service Coverage District (e.g. Wuse 2, Abuja)"
                mode="outlined"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                error={!!errors.location}
                style={styles.input}
              />
            )}
          />
          {errors.location && <HelperText type="error">{errors.location.message}</HelperText>}

          <Text variant="bodyLarge" style={styles.label}>
            Service Gallery (Upload Photos)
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

          <Button
            mode="contained"
            onPress={handleSubmit(onSubmit)}
            disabled={loading}
            style={styles.submitBtn}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              'Publish Service Listing'
            )}
          </Button>
        </View>
        <View style={{ height: Math.max(40, insets.bottom) }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 12,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  introHeader: {
    padding: 20,
    paddingBottom: 0,
  },
  formContainer: {
    padding: 20,
  },
  input: {
    marginBottom: 8,
  },
  label: {
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  categoriesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  categoryBtn: {
    marginRight: 8,
    marginBottom: 8,
  },
  submitBtn: {
    marginTop: 24,
    borderRadius: 12,
    paddingVertical: 6,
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
});
