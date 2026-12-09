import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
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
import { ImageLightboxModal } from '../../src/components/ImageLightboxModal';
import { ResponsiveShell } from '../../src/components/ResponsiveShell';
import { SafeImage } from '../../src/components/SafeImage';
import { CHAT_QUICK_LOCATION_CHIPS } from '../../src/constants/campus';
import { useAppData } from '../../src/context/AppDataContext';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/context/ThemeContext';
import { dataBackend } from '../../src/data/backend';
import { FONTS, RADII } from '../../src/theme/tokens';
import { ChatMessage, Fulfillment, LocalImageInput, Post } from '../../src/types/models';
import { formatMessageTimestamp } from '../../src/utils/time';

function AnimatedMessageBubble({
  message,
  isMine,
  onOpenImage,
}: {
  message: ChatMessage;
  isMine: boolean;
  onOpenImage: (uri: string) => void;
}) {
  const { colors } = useTheme();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 180,
      useNativeDriver: false,
    }).start();
  }, [anim]);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [8, 0],
  });

  if (message.isSystem) {
    return (
      <Animated.View
        style={[
          styles.systemMsgWrap,
          {
            opacity: anim,
            transform: [{ translateY }],
          },
        ]}
      >
        <View
          style={[
            styles.systemCard,
            { backgroundColor: colors.resolvedBg, borderColor: colors.resolvedBorder },
          ]}
        >
          <Feather name="check-circle" size={14} color={colors.resolvedText} />
          <Text
            style={[
              styles.systemText,
              { color: colors.resolvedText, fontFamily: FONTS.medium },
            ]}
          >
            {message.body}
          </Text>
        </View>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      style={[
        styles.msgRow,
        {
          justifyContent: isMine ? 'flex-end' : 'flex-start',
          opacity: anim,
          transform: [{ translateY }],
        },
      ]}
    >
      <View
        style={[
          styles.msgBubble,
          {
            backgroundColor: isMine ? colors.accentTint : colors.card,
            borderColor: isMine ? colors.accent : colors.border,
          },
        ]}
      >
        {!isMine ? (
          <Text
            style={[
              styles.msgSender,
              { color: colors.accent, fontFamily: FONTS.semiBold },
            ]}
          >
            u/{message.senderUsername}
          </Text>
        ) : null}

        {message.imageUrl ? (
          <Pressable
            onPress={() => onOpenImage(message.imageUrl!)}
            accessibilityLabel="View full-screen chat photo"
            style={[styles.chatImageWrap, { borderColor: colors.border }]}
          >
            <SafeImage
              uri={message.imageUrl}
              resizeMode="cover"
              style={styles.chatImage}
              containerStyle={styles.chatImage}
            />
          </Pressable>
        ) : null}

        {message.body.trim().length > 0 ? (
          <Text
            style={[
              styles.msgBody,
              { color: colors.textPrimary, fontFamily: FONTS.regular },
            ]}
          >
            {message.body}
          </Text>
        ) : null}

        <Text
          style={[
            styles.msgTime,
            { color: colors.textSecondary, fontFamily: FONTS.regular },
          ]}
        >
          {formatMessageTimestamp(message.createdAt)}
        </Text>
      </View>
    </Animated.View>
  );
}

export default function FulfillmentChatScreen() {
  const router = useRouter();
  const { fulfillmentId } = useLocalSearchParams<{ fulfillmentId: string }>();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const { colors } = useTheme();
  const { user } = useAuth();
  const { refreshPosts, refreshNotifications, refreshChats, markChatRead } = useAppData();

  const [fulfillment, setFulfillment] = useState<Fulfillment | null>(null);
  const [linkedPost, setLinkedPost] = useState<Post | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [draftText, setDraftText] = useState('');
  const [pendingImage, setPendingImage] = useState<LocalImageInput | null>(null);
  const [showMobilePickerOptions, setShowMobilePickerOptions] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isMarkingReturned, setIsMarkingReturned] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const listRef = useRef<FlatList<ChatMessage>>(null);
  const clearAfterEnterRef = useRef(false);
  const isScreenFocusedRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      isScreenFocusedRef.current = true;
      if (user && fulfillmentId) {
        void markChatRead(fulfillmentId);
      }
      return () => {
        isScreenFocusedRef.current = false;
      };
    }, [user, fulfillmentId, markChatRead])
  );

  const loadThread = useCallback(async () => {
    if (!user || !fulfillmentId) {
      setIsLoading(false);
      return;
    }

    try {
      const ctx = await dataBackend.getFulfillmentContext(user, fulfillmentId);
      if (!ctx) {
        setFulfillment(null);
        setLinkedPost(null);
        setMessages([]);
      } else {
        setFulfillment(ctx.fulfillment);
        setLinkedPost(ctx.post);
        const list = await dataBackend.listMessages(fulfillmentId);
        setMessages(list);
        if (isScreenFocusedRef.current) {
          await markChatRead(fulfillmentId);
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not load conversation.');
    } finally {
      setIsLoading(false);
    }
  }, [user, fulfillmentId, markChatRead]);

  useEffect(() => {
    setIsLoading(true);
    void loadThread();
  }, [loadThread]);

  useEffect(() => {
    if (!fulfillmentId || !user) {
      return undefined;
    }

    const unsubscribe = dataBackend.subscribeToMessages(
      fulfillmentId,
      (incoming) => {
        setMessages((prev) => {
          if (prev.some((m) => m.id === incoming.id)) {
            return prev;
          }
          return [...prev, incoming];
        });
        if (isScreenFocusedRef.current) {
          void markChatRead(fulfillmentId);
        }
      },
      () => {
        void loadThread();
      }
    );

    return () => {
      unsubscribe();
    };
  }, [fulfillmentId, user, loadThread, markChatRead]);

  const sendPayload = async (
    textToSend: string,
    imageToSend: LocalImageInput | null,
    clearComposer = false
  ) => {
    if (!user || !fulfillment) {
      return;
    }
    const clean = textToSend.trim();
    if ((!clean && !imageToSend) || isSending) {
      return;
    }

    if (clearComposer) {
      setDraftText('');
      setPendingImage(null);
      setShowMobilePickerOptions(false);
    }
    setIsSending(true);
    setErrorMsg(null);
    try {
      const sent = await dataBackend.sendMessage(
        user,
        fulfillment,
        linkedPost,
        clean,
        imageToSend
      );
      setMessages((prev) => (prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]));
      await refreshChats();
      setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true });
      }, 60);
    } catch (err) {
      if (clearComposer) {
        setDraftText(textToSend);
        setPendingImage(imageToSend);
      }
      setErrorMsg(err instanceof Error ? err.message : 'Could not send message.');
    } finally {
      setIsSending(false);
    }
  };

  const pickChatImageFromLibrary = async () => {
    setErrorMsg(null);
    setShowMobilePickerOptions(false);

    if (Platform.OS !== 'web') {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setErrorMsg('Photo library permission is needed to attach a photo.');
        return;
      }
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: false,
      quality: 0.85,
      base64: Platform.OS !== 'web',
    });

    if (result.canceled || !result.assets?.[0]) {
      return;
    }

    const asset = result.assets[0];
    setPendingImage({
      uri: asset.uri,
      name: asset.fileName ?? undefined,
      mimeType: asset.mimeType ?? 'image/jpeg',
      base64: asset.base64 ?? null,
      width: asset.width,
      height: asset.height,
    });
  };

  const takeChatPhotoWithCamera = async () => {
    setErrorMsg(null);
    setShowMobilePickerOptions(false);

    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setErrorMsg('Camera permission is needed to capture a photo.');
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
    setPendingImage({
      uri: asset.uri,
      name: asset.fileName ?? undefined,
      mimeType: asset.mimeType ?? 'image/jpeg',
      base64: asset.base64 ?? null,
      width: asset.width,
      height: asset.height,
    });
  };

  const handleAttachButtonPress = () => {
    if (Platform.OS === 'web') {
      void pickChatImageFromLibrary();
      return;
    }
    setShowMobilePickerOptions((prev) => !prev);
  };

  const handleMarkReturned = async () => {
    if (!user || !fulfillment || isMarkingReturned) {
      return;
    }
    setIsMarkingReturned(true);
    setErrorMsg(null);
    try {
      const result = await dataBackend.markItemReturned(user, fulfillment, linkedPost);
      setFulfillment(result.fulfillment);
      if (result.post) {
        setLinkedPost(result.post);
      }
      setMessages((prev) =>
        prev.some((m) => m.id === result.systemMessage.id)
          ? prev
          : [...prev, result.systemMessage]
      );
      await refreshPosts();
      await refreshNotifications();
      await refreshChats();
      setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true });
      }, 60);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not mark item as returned.');
    } finally {
      setIsMarkingReturned(false);
    }
  };

  const handleDraftChange = (nextText: string) => {
    if (clearAfterEnterRef.current) {
      clearAfterEnterRef.current = false;
      setDraftText('');
      return;
    }
    setDraftText(nextText);
  };

  const handleComposerKeyPress: NonNullable<
    React.ComponentProps<typeof TextInput>['onKeyPress']
  > = (e) => {
    if (Platform.OS !== 'web') {
      return;
    }
    const nativeEvt = e.nativeEvent as { key?: string; shiftKey?: boolean };
    if (nativeEvt.key === 'Enter' && !nativeEvt.shiftKey) {
      e.preventDefault?.();
      clearAfterEnterRef.current = true;
      const snapshotText = draftText;
      const snapshotImage = pendingImage;
      void sendPayload(snapshotText, snapshotImage, true);
    }
  };

  if (isLoading) {
    return (
      <ResponsiveShell>
        <View style={styles.centerState}>
          <ActivityIndicator color={colors.accent} />
          <Text style={[styles.stateText, { color: colors.textSecondary, fontFamily: FONTS.regular }]}>
            Opening handoff thread...
          </Text>
        </View>
      </ResponsiveShell>
    );
  }

  if (!fulfillment || !user) {
    return (
      <ResponsiveShell>
        <View
          style={[
            styles.columnWrap,
            { paddingHorizontal: isDesktop ? 32 : 16, paddingTop: 24 },
          ]}
        >
          <Pressable
            onPress={() => router.replace('/(tabs)/chats')}
            style={[
              styles.backBtn,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Feather name="arrow-left" size={16} color={colors.textPrimary} />
            <Text style={[styles.backText, { color: colors.textPrimary, fontFamily: FONTS.medium }]}>
              Back to Chats
            </Text>
          </Pressable>

          <View style={[styles.errorPanel, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.errorHeading, { color: colors.textPrimary, fontFamily: FONTS.bold }]}>
              Thread unavailable
            </Text>
            <Text style={[styles.stateText, { color: colors.textSecondary, fontFamily: FONTS.regular }]}>
              Only participants of this post fulfillment can access this conversation.
            </Text>
          </View>
        </View>
      </ResponsiveShell>
    );
  }

  const isPostOwner = user.id === fulfillment.postOwnerId;
  const isReturned = fulfillment.status === 'returned' || linkedPost?.status === 'resolved';
  const partnerUsername = isPostOwner ? fulfillment.finderUsername : fulfillment.ownerUsername;
  const canSend = !isSending && (draftText.trim().length > 0 || pendingImage !== null);

  return (
    <ResponsiveShell>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[
          styles.chatColumn,
          {
            paddingHorizontal: isDesktop ? 32 : 12,
            paddingTop: isDesktop ? 20 : 12,
            paddingBottom: isDesktop ? 20 : 12,
          },
        ]}
      >
        {/* Pinned Item Summary Header */}
        <View
          style={[
            styles.pinnedHeader,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.headerTopBar}>
            <Pressable
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace('/(tabs)/chats')
              }
              style={[
                styles.backChip,
                { backgroundColor: colors.panel, borderColor: colors.border },
              ]}
            >
              <Feather name="arrow-left" size={15} color={colors.textPrimary} />
              <Text
                style={[
                  styles.backChipText,
                  { color: colors.textPrimary, fontFamily: FONTS.medium },
                ]}
              >
                Chats
              </Text>
            </Pressable>

            <View style={styles.headerRightActions}>
              <View
                style={[
                  styles.statusTag,
                  {
                    backgroundColor: isReturned ? colors.resolvedBg : colors.accentTint,
                    borderColor: isReturned ? colors.resolvedBorder : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusTagText,
                    {
                      color: isReturned ? colors.resolvedText : colors.accent,
                      fontFamily: FONTS.semiBold,
                    },
                  ]}
                >
                  {isReturned ? 'Returned / Resolved' : 'Active handoff'}
                </Text>
              </View>

              {isPostOwner && !isReturned ? (
                <Pressable
                  disabled={isMarkingReturned}
                  onPress={() => void handleMarkReturned()}
                  style={[
                    styles.returnedBtn,
                    {
                      backgroundColor: colors.accent,
                      opacity: isMarkingReturned ? 0.65 : 1,
                    },
                  ]}
                >
                  <Feather name="check" size={14} color={colors.accentTextOnFill} />
                  <Text
                    style={[
                      styles.returnedBtnText,
                      { color: colors.accentTextOnFill, fontFamily: FONTS.semiBold },
                    ]}
                  >
                    {isMarkingReturned ? 'Updating...' : 'Mark Item Returned'}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          <Pressable
            onPress={() => {
              if (linkedPost) {
                router.push(`/post/${linkedPost.id}`);
              }
            }}
            style={styles.pinnedItemRow}
          >
            {linkedPost?.imageUrls[0] ? (
              <SafeImage
                uri={linkedPost.imageUrls[0]}
                style={styles.itemThumb}
                containerStyle={styles.itemThumb}
                compactFallback
              />
            ) : (
              <View
                style={[
                  styles.itemThumbFallback,
                  { backgroundColor: colors.panel, borderColor: colors.border },
                ]}
              >
                <Feather name="package" size={20} color={colors.textSecondary} />
              </View>
            )}

            <View style={styles.pinnedItemInfo}>
              <Text
                numberOfLines={1}
                style={[
                  styles.pinnedItemTitle,
                  { color: colors.textPrimary, fontFamily: FONTS.bold },
                ]}
              >
                {linkedPost?.title || 'Linked campus item'}
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  styles.pinnedItemMeta,
                  { color: colors.textSecondary, fontFamily: FONTS.regular },
                ]}
              >
                {linkedPost
                  ? `${linkedPost.section === 'lost' ? 'Last seen at' : 'Found at'}: ${linkedPost.location}`
                  : 'Post details'}{' '}
                · Chat with u/{partnerUsername}
              </Text>
            </View>
          </Pressable>
        </View>

        {/* Real-time Message Thread */}
        <View
          style={[
            styles.messagesShell,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.messagesContent}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
            renderItem={({ item }) => (
              <AnimatedMessageBubble
                message={item}
                isMine={!item.isSystem && item.senderId === user.id}
                onOpenImage={(uri) => setLightboxImage(uri)}
              />
            )}
          />

          {errorMsg ? (
            <View
              style={[
                styles.errorBanner,
                { backgroundColor: colors.dangerBg, borderTopColor: colors.dangerBorder },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.danger, fontFamily: FONTS.medium }]}>
                {errorMsg}
              </Text>
            </View>
          ) : null}

          {/* Quick-Send Campus Location Chips */}
          <View style={[styles.quickChipsBar, { borderTopColor: colors.border }]}>
            <ScrollView
              horizontal
              keyboardShouldPersistTaps="handled"
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickChipsContent}
            >
              {CHAT_QUICK_LOCATION_CHIPS.map((chip) => (
                <Pressable
                  key={chip}
                  disabled={isSending}
                  onPress={() => void sendPayload(chip, null, false)}
                  style={({ pressed }) => [
                    styles.quickChip,
                    {
                      backgroundColor: pressed ? colors.accentTint : colors.panel,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Feather name="map-pin" size={12} color={colors.accent} />
                  <Text
                    style={[
                      styles.quickChipText,
                      { color: colors.textPrimary, fontFamily: FONTS.medium },
                    ]}
                  >
                    {chip}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {showMobilePickerOptions && Platform.OS !== 'web' ? (
            <View
              style={[
                styles.mobilePickerBar,
                { backgroundColor: colors.panel, borderTopColor: colors.border },
              ]}
            >
              <Pressable
                onPress={() => void pickChatImageFromLibrary()}
                style={[
                  styles.mobilePickerBtn,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <Feather name="image" size={14} color={colors.textPrimary} />
                <Text
                  style={[
                    styles.mobilePickerText,
                    { color: colors.textPrimary, fontFamily: FONTS.medium },
                  ]}
                >
                  Photo Library
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void takeChatPhotoWithCamera()}
                style={[
                  styles.mobilePickerBtn,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <Feather name="camera" size={14} color={colors.textPrimary} />
                <Text
                  style={[
                    styles.mobilePickerText,
                    { color: colors.textPrimary, fontFamily: FONTS.medium },
                  ]}
                >
                  Take Photo
                </Text>
              </Pressable>
            </View>
          ) : null}

          {pendingImage ? (
            <View
              style={[
                styles.pendingImageBar,
                { backgroundColor: colors.panel, borderTopColor: colors.border },
              ]}
            >
              <View style={[styles.pendingThumbWrap, { borderColor: colors.border }]}>
                <SafeImage
                  uri={pendingImage.uri}
                  style={styles.pendingThumb}
                  containerStyle={styles.pendingThumb}
                  compactFallback
                />
              </View>
              <View style={styles.pendingCopy}>
                <Text
                  style={[
                    styles.pendingTitle,
                    { color: colors.textPrimary, fontFamily: FONTS.medium },
                  ]}
                >
                  Photo attached
                </Text>
                <Text
                  style={[
                    styles.pendingSub,
                    { color: colors.textSecondary, fontFamily: FONTS.regular },
                  ]}
                >
                  Send alone or add a note below.
                </Text>
              </View>
              <Pressable
                onPress={() => setPendingImage(null)}
                hitSlop={8}
                accessibilityLabel="Remove attached photo"
                style={[
                  styles.removePendingBtn,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <Feather name="x" size={15} color={colors.danger} />
              </Pressable>
            </View>
          ) : null}

          {/* Composer */}
          <View style={[styles.composerRow, { borderTopColor: colors.border }]}>
            <Pressable
              disabled={isSending}
              onPress={handleAttachButtonPress}
              accessibilityLabel="Attach photo"
              style={[
                styles.attachBtn,
                {
                  backgroundColor: pendingImage ? colors.accentTint : colors.panel,
                  borderColor: pendingImage ? colors.accent : colors.border,
                  opacity: isSending ? 0.5 : 1,
                },
              ]}
            >
              <Feather
                name="image"
                size={18}
                color={pendingImage ? colors.accent : colors.textPrimary}
              />
            </Pressable>

            <TextInput
              value={draftText}
              onChangeText={handleDraftChange}
              onKeyPress={handleComposerKeyPress}
              multiline
              placeholder="Write a message about pickup or drop-off..."
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.composerInput,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                  fontFamily: FONTS.regular,
                },
              ]}
            />
            <Pressable
              disabled={!canSend}
              onPress={() => void sendPayload(draftText, pendingImage, true)}
              style={[
                styles.sendBtn,
                {
                  backgroundColor: colors.accent,
                  opacity: canSend ? 1 : 0.5,
                },
              ]}
            >
              <Feather name="send" size={16} color={colors.accentTextOnFill} />
              <Text
                style={[
                  styles.sendBtnText,
                  { color: colors.accentTextOnFill, fontFamily: FONTS.semiBold },
                ]}
              >
                Send
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <ImageLightboxModal
        visible={Boolean(lightboxImage)}
        images={lightboxImage ? [lightboxImage] : []}
        initialIndex={0}
        title={linkedPost?.title || 'Chat Photo'}
        onClose={() => setLightboxImage(null)}
      />
    </ResponsiveShell>
  );
}

const styles = StyleSheet.create({
  centerState: {
    flex: 1,
    width: '100%',
    maxWidth: 860,
    padding: 32,
    gap: 10,
    alignItems: 'flex-start',
  },
  columnWrap: {
    width: '100%',
    maxWidth: 860,
    gap: 16,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.sm,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: 13,
  },
  errorPanel: {
    borderWidth: 1,
    borderRadius: RADII.md,
    padding: 20,
    gap: 6,
  },
  errorHeading: {
    fontSize: 17,
  },
  stateText: {
    fontSize: 14,
  },
  chatColumn: {
    flex: 1,
    width: '100%',
    maxWidth: 860,
    gap: 12,
  },
  pinnedHeader: {
    borderWidth: 1,
    borderRadius: RADII.md,
    padding: 14,
    gap: 12,
  },
  headerTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  backChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  backChipText: {
    fontSize: 13,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusTag: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  statusTagText: {
    fontSize: 12,
  },
  returnedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.sm,
  },
  returnedBtnText: {
    fontSize: 13,
  },
  pinnedItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  itemThumb: {
    width: 46,
    height: 46,
    borderRadius: RADII.sm,
  },
  itemThumbFallback: {
    width: 46,
    height: 46,
    borderRadius: RADII.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinnedItemInfo: {
    flex: 1,
    gap: 2,
  },
  pinnedItemTitle: {
    fontSize: 15,
  },
  pinnedItemMeta: {
    fontSize: 13,
  },
  messagesShell: {
    flex: 1,
    borderWidth: 1,
    borderRadius: RADII.md,
    overflow: 'hidden',
  },
  messagesContent: {
    padding: 16,
    gap: 10,
    flexGrow: 1,
  },
  systemMsgWrap: {
    alignItems: 'flex-start',
    marginVertical: 4,
  },
  systemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  systemText: {
    fontSize: 13,
  },
  msgRow: {
    flexDirection: 'row',
    width: '100%',
  },
  msgBubble: {
    maxWidth: '78%',
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 6,
  },
  msgSender: {
    fontSize: 12,
  },
  chatImageWrap: {
    borderRadius: RADII.sm,
    borderWidth: 1,
    overflow: 'hidden',
  },
  chatImage: {
    width: 220,
    height: 165,
    borderRadius: RADII.sm,
  },
  msgBody: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'left',
  },
  msgTime: {
    fontSize: 11,
    alignSelf: 'flex-end',
  },
  errorBanner: {
    borderTopWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  errorText: {
    fontSize: 12,
  },
  quickChipsBar: {
    borderTopWidth: 1,
    paddingVertical: 8,
  },
  quickChipsContent: {
    paddingHorizontal: 12,
    gap: 8,
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  quickChipText: {
    fontSize: 12,
  },
  mobilePickerBar: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  mobilePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  mobilePickerText: {
    fontSize: 13,
  },
  pendingImageBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  pendingThumbWrap: {
    width: 52,
    height: 52,
    borderRadius: RADII.sm,
    borderWidth: 1,
    overflow: 'hidden',
  },
  pendingThumb: {
    width: 52,
    height: 52,
  },
  pendingCopy: {
    flex: 1,
    gap: 2,
  },
  pendingTitle: {
    fontSize: 13,
  },
  pendingSub: {
    fontSize: 12,
  },
  removePendingBtn: {
    width: 30,
    height: 30,
    borderRadius: RADII.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
  },
  attachBtn: {
    width: 40,
    height: 40,
    borderRadius: RADII.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    paddingVertical: 9,
    maxHeight: 100,
    minHeight: 40,
    fontSize: 14,
    lineHeight: 20,
  },
  sendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 40,
    borderRadius: RADII.sm,
    justifyContent: 'center',
  },
  sendBtnText: {
    fontSize: 13,
  },
});
