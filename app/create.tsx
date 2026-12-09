import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { ComponentRef, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { BulletinConfirmModal } from '../src/components/BulletinConfirmModal';
import { FulfillRequestModal } from '../src/components/FulfillRequestModal';
import { LocationPickerModal } from '../src/components/LocationPickerModal';
import { ResponsiveShell } from '../src/components/ResponsiveShell';
import { SafeImage } from '../src/components/SafeImage';
import { ITEM_CATEGORIES } from '../src/constants/campus';
import { useAppData } from '../src/context/AppDataContext';
import { useAuth } from '../src/context/AuthContext';
import { useTheme } from '../src/context/ThemeContext';
import { FONTS, RADII } from '../src/theme/tokens';
import {
  ItemCategory,
  KeywordMatchAnalysis,
  LocalImageInput,
  Post,
  PostSection,
} from '../src/types/models';
import { findMatchingPostsForDraft } from '../src/utils/keywordMatcher';

const MAX_PHOTOS = 5;

export default function CreatePostScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ section?: string }>();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const { colors } = useTheme();
  const { user } = useAuth();
  const { posts, createPost, fulfillPost } = useAppData();

  const initialSection: PostSection = params.section === 'found' ? 'found' : 'lost';

  const [section, setSection] = useState<PostSection>(initialSection);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<ItemCategory | null>(null);
  const [images, setImages] = useState<LocalImageInput[]>([]);

  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);

  const [isDragActive, setIsDragActive] = useState(false);
  const [confirmModalVisible, setConfirmModalVisible] = useState(false);
  const [matchAnalysis, setMatchAnalysis] = useState<KeywordMatchAnalysis | null>(null);
  const [fulfillTargetPost, setFulfillTargetPost] = useState<Post | null>(null);

  const dropzoneRef = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    if (params.section === 'found' || params.section === 'lost') {
      setSection(params.section);
    }
  }, [params.section]);

  // Web drag-and-drop support onto the photo upload area
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      return undefined;
    }
    const node = dropzoneRef.current as unknown as HTMLElement | null;
    if (!node || typeof node.addEventListener !== 'function') {
      return undefined;
    }

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragActive(true);
    };

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragActive(false);
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragActive(false);

      const fileList = e.dataTransfer?.files;
      if (!fileList || fileList.length === 0) {
        return;
      }

      const imageFiles = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
      if (imageFiles.length === 0) {
        return;
      }

      imageFiles.slice(0, MAX_PHOTOS).forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = typeof reader.result === 'string' ? reader.result : '';
          if (!result) {
            return;
          }
          setImages((prev) => {
            if (prev.length >= MAX_PHOTOS) {
              return prev;
            }
            return [
              ...prev,
              {
                uri: result,
                name: file.name,
                mimeType: file.type || 'image/jpeg',
              },
            ];
          });
        };
        reader.readAsDataURL(file);
      });
    };

    node.addEventListener('dragover', handleDragOver);
    node.addEventListener('dragleave', handleDragLeave);
    node.addEventListener('drop', handleDrop);

    return () => {
      node.removeEventListener('dragover', handleDragOver);
      node.removeEventListener('dragleave', handleDragLeave);
      node.removeEventListener('drop', handleDrop);
    };
  }, []);

  const pickFromLibrary = async () => {
    setFormError(null);
    if (images.length >= MAX_PHOTOS) {
      setFormError(`You can attach up to ${MAX_PHOTOS} photos per post.`);
      return;
    }

    if (Platform.OS !== 'web') {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setFormError('Photo library permission is needed to attach item images.');
        return;
      }
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_PHOTOS - images.length,
      quality: 0.85,
      base64: Platform.OS !== 'web',
    });

    if (result.canceled || !result.assets) {
      return;
    }

    const picked: LocalImageInput[] = result.assets.map((asset) => ({
      uri: asset.uri,
      name: asset.fileName ?? undefined,
      mimeType: asset.mimeType ?? 'image/jpeg',
      base64: asset.base64 ?? null,
      width: asset.width,
      height: asset.height,
    }));

    setImages((prev) => [...prev, ...picked].slice(0, MAX_PHOTOS));
  };

  const takePhotoWithCamera = async () => {
    setFormError(null);
    if (images.length >= MAX_PHOTOS) {
      setFormError(`You can attach up to ${MAX_PHOTOS} photos per post.`);
      return;
    }

    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setFormError('Camera permission is needed to take an item photo.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      base64: true,
    });

    if (result.canceled || !result.assets?.[0]) {
      return;
    }

    const asset = result.assets[0];
    setImages((prev) =>
      [
        ...prev,
        {
          uri: asset.uri,
          name: asset.fileName ?? undefined,
          mimeType: asset.mimeType ?? 'image/jpeg',
          base64: asset.base64 ?? null,
          width: asset.width,
          height: asset.height,
        },
      ].slice(0, MAX_PHOTOS)
    );
  };

  const removeImageAt = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const validateFields = (): boolean => {
    if (!title.trim()) {
      setFormError('Enter a clear item title.');
      return false;
    }
    if (!body.trim()) {
      setFormError('Add a short description with identifying details.');
      return false;
    }
    if (!location) {
      setFormError(
        section === 'lost'
          ? 'Select where the item was last seen on campus.'
          : 'Select where you found the item on campus.'
      );
      return false;
    }
    setFormError(null);
    return true;
  };

  const publishPost = async () => {
    setIsPublishing(true);
    setFormError(null);
    try {
      await createPost({
        section,
        title: title.trim(),
        body: body.trim(),
        location,
        category,
        imageFiles: images,
      });
      setConfirmModalVisible(false);
      router.replace(section === 'lost' ? '/(tabs)/lost' : '/(tabs)/bulletin');
    } catch (err) {
      setConfirmModalVisible(false);
      setFormError(err instanceof Error ? err.message : 'Could not publish post.');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleSubmitPress = async () => {
    if (!validateFields()) {
      return;
    }

    const analysis = findMatchingPostsForDraft(
      section,
      {
        title: title.trim(),
        body: body.trim(),
        location,
        category,
      },
      posts,
      user?.id
    );
    setMatchAnalysis(analysis);
    setConfirmModalVisible(true);
  };

  const handleFulfillMatchFromModal = (matchedPost: Post) => {
    setConfirmModalVisible(false);
    setFulfillTargetPost(matchedPost);
  };

  const handleViewMatchedPostFromModal = (matchedPost: Post) => {
    setConfirmModalVisible(false);
    router.push(`/post/${matchedPost.id}`);
  };

  const handleSubmitFulfill = async (post: Post, note: string) => {
    const fulfillment = await fulfillPost(post, note);
    setFulfillTargetPost(null);
    router.replace(`/chat/${fulfillment.id}`);
  };

  const locationLabel = section === 'lost' ? 'Last seen at' : 'Found at';

  return (
    <ResponsiveShell>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flexOne}
      >
        <ScrollView
          style={styles.flexOne}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: isDesktop ? 32 : 16,
              paddingTop: isDesktop ? 24 : 16,
              paddingBottom: 48,
            },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.topBar}>
            <Pressable
              onPress={() =>
                router.canGoBack()
                  ? router.back()
                  : router.replace(section === 'lost' ? '/(tabs)/lost' : '/(tabs)/bulletin')
              }
              style={[
                styles.backBtn,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Feather name="arrow-left" size={16} color={colors.textPrimary} />
              <Text style={[styles.backText, { color: colors.textPrimary, fontFamily: FONTS.medium }]}>
                Back
              </Text>
            </Pressable>
          </View>

          <View style={styles.headingBlock}>
            <Text style={[styles.pageTitle, { color: colors.textPrimary, fontFamily: FONTS.bold }]}>
              Create Post
            </Text>
            <Text
              style={[
                styles.pageSubtitle,
                { color: colors.textSecondary, fontFamily: FONTS.regular },
              ]}
            >
              Share clear details and real photos so RNSIT students can identify the item quickly.
            </Text>
          </View>

          <View
            style={[
              styles.formCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.fieldBlock}>
              <Text style={[styles.label, { color: colors.textPrimary, fontFamily: FONTS.semiBold }]}>
                Section
              </Text>
              <View style={styles.sectionGrid}>
                <Pressable
                  onPress={() => setSection('lost')}
                  style={[
                    styles.sectionBtn,
                    {
                      backgroundColor: section === 'lost' ? colors.accentTint : colors.panel,
                      borderColor: section === 'lost' ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Feather
                    name="search"
                    size={16}
                    color={section === 'lost' ? colors.accent : colors.textSecondary}
                  />
                  <View style={styles.sectionCopy}>
                    <Text
                      style={[
                        styles.sectionBtnTitle,
                        {
                          color: section === 'lost' ? colors.accent : colors.textPrimary,
                          fontFamily: FONTS.semiBold,
                        },
                      ]}
                    >
                      Lost Item Requests
                    </Text>
                    <Text
                      style={[
                        styles.sectionBtnSub,
                        { color: colors.textSecondary, fontFamily: FONTS.regular },
                      ]}
                    >
                      I lost something on campus
                    </Text>
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => setSection('found')}
                  style={[
                    styles.sectionBtn,
                    {
                      backgroundColor: section === 'found' ? colors.accentTint : colors.panel,
                      borderColor: section === 'found' ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Feather
                    name="clipboard"
                    size={16}
                    color={section === 'found' ? colors.accent : colors.textSecondary}
                  />
                  <View style={styles.sectionCopy}>
                    <Text
                      style={[
                        styles.sectionBtnTitle,
                        {
                          color: section === 'found' ? colors.accent : colors.textPrimary,
                          fontFamily: FONTS.semiBold,
                        },
                      ]}
                    >
                      Bulletin Board
                    </Text>
                    <Text
                      style={[
                        styles.sectionBtnSub,
                        { color: colors.textSecondary, fontFamily: FONTS.regular },
                      ]}
                    >
                      I found an item on campus
                    </Text>
                  </View>
                </Pressable>
              </View>
            </View>

            <View style={styles.fieldBlock}>
              <Text style={[styles.label, { color: colors.textPrimary, fontFamily: FONTS.semiBold }]}>
                Item Title *
              </Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder={
                  section === 'lost'
                    ? 'Example: Black Casio fx-991ES Plus scientific calculator'
                    : 'Example: Found black Casio scientific calculator'
                }
                placeholderTextColor={colors.textSecondary}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                    fontFamily: FONTS.regular,
                  },
                ]}
              />
            </View>

            <View style={styles.fieldBlock}>
              <Text style={[styles.label, { color: colors.textPrimary, fontFamily: FONTS.semiBold }]}>
                Description *
              </Text>
              <TextInput
                value={body}
                onChangeText={setBody}
                multiline
                numberOfLines={4}
                placeholder={
                  section === 'lost'
                    ? 'Mention color, brand, stickers, room number, or time you noticed it missing...'
                    : 'Mention where you found it, distinguishing marks, or where you left it for pickup...'
                }
                placeholderTextColor={colors.textSecondary}
                style={[
                  styles.textArea,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                    fontFamily: FONTS.regular,
                  },
                ]}
              />
            </View>

            <View style={styles.fieldBlock}>
              <Text style={[styles.label, { color: colors.textPrimary, fontFamily: FONTS.semiBold }]}>
                {locationLabel} *
              </Text>
              <Pressable
                onPress={() => setShowLocationPicker(true)}
                style={[
                  styles.pickerTrigger,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.pickerLeft}>
                  <Feather
                    name="map-pin"
                    size={16}
                    color={location ? colors.accent : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.pickerText,
                      {
                        color: location ? colors.textPrimary : colors.textSecondary,
                        fontFamily: location ? FONTS.medium : FONTS.regular,
                      },
                    ]}
                  >
                    {location || 'Select an RNSIT campus location'}
                  </Text>
                </View>
                <Feather name="chevron-down" size={16} color={colors.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.fieldBlock}>
              <Text style={[styles.label, { color: colors.textPrimary, fontFamily: FONTS.semiBold }]}>
                Item Category (optional)
              </Text>
              <View style={styles.categoryWrap}>
                {ITEM_CATEGORIES.map((cat) => {
                  const selected = category === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => setCategory(selected ? null : cat)}
                      style={[
                        styles.categoryChip,
                        {
                          backgroundColor: selected ? colors.accentTint : colors.panel,
                          borderColor: selected ? colors.accent : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.categoryChipText,
                          {
                            color: selected ? colors.accent : colors.textPrimary,
                            fontFamily: selected ? FONTS.semiBold : FONTS.regular,
                          },
                        ]}
                      >
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.fieldBlock}>
              <Text style={[styles.label, { color: colors.textPrimary, fontFamily: FONTS.semiBold }]}>
                Item Photos (up to {MAX_PHOTOS})
              </Text>

              <View
                ref={dropzoneRef}
                style={[
                  styles.uploadZone,
                  {
                    backgroundColor: isDragActive ? colors.accentTint : colors.background,
                    borderColor: isDragActive ? colors.accent : colors.border,
                  },
                ]}
              >
                <View style={styles.uploadCopy}>
                  <Feather name="upload" size={20} color={colors.accent} />
                  <Text
                    style={[
                      styles.uploadTitle,
                      { color: colors.textPrimary, fontFamily: FONTS.medium },
                    ]}
                  >
                    {Platform.OS === 'web'
                      ? 'Select or drop item photos from your computer'
                      : 'Attach photos of the item'}
                  </Text>
                  <Text
                    style={[
                      styles.uploadHint,
                      { color: colors.textSecondary, fontFamily: FONTS.regular },
                    ]}
                  >
                    {Platform.OS === 'web'
                      ? 'Large images are compressed automatically before saving.'
                      : 'Choose from photo library or capture with your camera.'}
                  </Text>
                </View>

                <View style={styles.uploadBtnRow}>
                  <Pressable
                    onPress={() => void pickFromLibrary()}
                    style={[
                      styles.uploadBtn,
                      { backgroundColor: colors.panel, borderColor: colors.border },
                    ]}
                  >
                    <Feather name="image" size={15} color={colors.textPrimary} />
                    <Text
                      style={[
                        styles.uploadBtnText,
                        { color: colors.textPrimary, fontFamily: FONTS.medium },
                      ]}
                    >
                      {Platform.OS === 'web' ? 'Choose Files' : 'Photo Library'}
                    </Text>
                  </Pressable>

                  {Platform.OS !== 'web' ? (
                    <Pressable
                      onPress={() => void takePhotoWithCamera()}
                      style={[
                        styles.uploadBtn,
                        { backgroundColor: colors.panel, borderColor: colors.border },
                      ]}
                    >
                      <Feather name="camera" size={15} color={colors.textPrimary} />
                      <Text
                        style={[
                          styles.uploadBtnText,
                          { color: colors.textPrimary, fontFamily: FONTS.medium },
                        ]}
                      >
                        Take Photo
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>

              {images.length > 0 ? (
                <View style={styles.previewGrid}>
                  {images.map((img, idx) => (
                    <View
                      key={`${img.uri}-${idx}`}
                      style={[
                        styles.previewCard,
                        { backgroundColor: colors.panel, borderColor: colors.border },
                      ]}
                    >
                      <SafeImage
                        uri={img.uri}
                        style={styles.previewImg}
                        containerStyle={styles.previewImg}
                        compactFallback
                      />
                      <Pressable
                        onPress={() => removeImageAt(idx)}
                        accessibilityLabel={`Remove photo ${idx + 1}`}
                        style={[
                          styles.removeImgBtn,
                          { backgroundColor: colors.card, borderColor: colors.border },
                        ]}
                      >
                        <Feather name="x" size={14} color={colors.danger} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>

            {formError ? (
              <View
                style={[
                  styles.errorBox,
                  { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
                ]}
              >
                <Feather name="alert-circle" size={15} color={colors.danger} />
                <Text style={[styles.errorText, { color: colors.danger, fontFamily: FONTS.medium }]}>
                  {formError}
                </Text>
              </View>
            ) : null}

            <View style={styles.submitRow}>
              <Pressable
                onPress={() =>
                  router.replace(section === 'lost' ? '/(tabs)/lost' : '/(tabs)/bulletin')
                }
                style={[
                  styles.cancelBtn,
                  { backgroundColor: colors.panel, borderColor: colors.border },
                ]}
              >
                <Text
                  style={[
                    styles.cancelBtnText,
                    { color: colors.textPrimary, fontFamily: FONTS.medium },
                  ]}
                >
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                disabled={isPublishing}
                onPress={() => void handleSubmitPress()}
                style={[
                  styles.submitBtn,
                  {
                    backgroundColor: colors.accent,
                    opacity: isPublishing ? 0.65 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.submitBtnText,
                    { color: colors.accentTextOnFill, fontFamily: FONTS.semiBold },
                  ]}
                >
                  {isPublishing ? 'Publishing...' : 'Check Matches and Post'}
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <LocationPickerModal
        visible={showLocationPicker}
        selectedLocation={location}
        title={section === 'lost' ? 'Where was it last seen?' : 'Where was it found?'}
        onSelect={setLocation}
        onClose={() => setShowLocationPicker(false)}
      />

      <BulletinConfirmModal
        visible={confirmModalVisible}
        section={section}
        draftTitle={title.trim()}
        draftLocation={location}
        photoCount={images.length}
        analysis={matchAnalysis}
        isPublishing={isPublishing}
        onGoBackAndEdit={() => setConfirmModalVisible(false)}
        onConfirmPublish={publishPost}
        onFulfillMatch={handleFulfillMatchFromModal}
        onViewMatchedPost={handleViewMatchedPostFromModal}
      />

      <FulfillRequestModal
        visible={Boolean(fulfillTargetPost)}
        post={fulfillTargetPost}
        onClose={() => setFulfillTargetPost(null)}
        onSubmit={handleSubmitFulfill}
      />
    </ResponsiveShell>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    width: '100%',
    maxWidth: 860,
    gap: 16,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  backText: {
    fontSize: 13,
  },
  headingBlock: {
    gap: 4,
  },
  pageTitle: {
    fontSize: 24,
    lineHeight: 30,
    textAlign: 'left',
  },
  pageSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'left',
  },
  formCard: {
    borderWidth: 1,
    borderRadius: RADII.md,
    padding: 18,
    gap: 18,
  },
  fieldBlock: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    textAlign: 'left',
  },
  sectionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  sectionBtn: {
    flex: 1,
    minWidth: 210,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  sectionCopy: {
    flex: 1,
    gap: 2,
  },
  sectionBtnTitle: {
    fontSize: 14,
  },
  sectionBtnSub: {
    fontSize: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: RADII.sm,
    padding: 12,
    minHeight: 100,
    textAlignVertical: 'top',
    fontSize: 14,
    lineHeight: 20,
  },
  pickerTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  pickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  pickerText: {
    fontSize: 14,
  },
  categoryWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  categoryChipText: {
    fontSize: 13,
  },
  uploadZone: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: RADII.sm,
    padding: 16,
    gap: 12,
    alignItems: 'flex-start',
  },
  uploadCopy: {
    gap: 4,
  },
  uploadTitle: {
    fontSize: 14,
  },
  uploadHint: {
    fontSize: 12,
    lineHeight: 17,
  },
  uploadBtnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  uploadBtnText: {
    fontSize: 13,
  },
  previewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  previewCard: {
    width: 94,
    height: 94,
    borderRadius: RADII.sm,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  previewImg: {
    width: 94,
    height: 94,
  },
  removeImgBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: RADII.xs,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
  },
  submitRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  cancelBtnText: {
    fontSize: 14,
  },
  submitBtn: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: RADII.sm,
  },
  submitBtnText: {
    fontSize: 14,
  },
});
