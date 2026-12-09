import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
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
import { SafeImage } from '../src/components/SafeImage';
import { useAuth } from '../src/context/AuthContext';
import { useTheme } from '../src/context/ThemeContext';
import { LOGIN_HERO_IMAGE_URL } from '../src/data/seedData';
import { FONTS, RADII } from '../src/theme/tokens';
import { normalizeUsernameInput, validateUsernameFormat } from '../src/utils/validation';

type AuthMode = 'login' | 'signup';

const DEMO_ACCOUNTS = [
  { email: 'rahul.cse@rnsit.ac.in', label: 'u/rahul_cse (CSE)' },
  { email: 'karthik.mech@rnsit.ac.in', label: 'u/karthik_mech (Mech)' },
  { email: 'ananya.ise@rnsit.ac.in', label: 'u/ananya_ise (ISE)' },
];

export default function LoginScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const { colors, mode: themeMode, toggleTheme } = useTheme();
  const { signIn, signUp, checkUsernameAvailable, isSupabaseMode } = useAuth();

  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [usernameFeedback, setUsernameFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const formAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    formAnim.setValue(0);
    Animated.timing(formAnim, {
      toValue: 1,
      duration: 240,
      useNativeDriver: false,
    }).start();
  }, [authMode, formAnim]);

  useEffect(() => {
    if (authMode !== 'signup') {
      setUsernameStatus('idle');
      setUsernameFeedback(null);
      return;
    }

    const cleaned = normalizeUsernameInput(username);
    if (!cleaned) {
      setUsernameStatus('idle');
      setUsernameFeedback(null);
      return;
    }

    const formatError = validateUsernameFormat(cleaned);
    if (formatError) {
      setUsernameStatus('invalid');
      setUsernameFeedback(formatError);
      return;
    }

    let cancelled = false;
    setUsernameStatus('checking');
    setUsernameFeedback('Checking availability...');

    const timer = setTimeout(() => {
      void checkUsernameAvailable(cleaned).then((available) => {
        if (cancelled) {
          return;
        }
        if (available) {
          setUsernameStatus('available');
          setUsernameFeedback(`u/${cleaned} is available`);
        } else {
          setUsernameStatus('taken');
          setUsernameFeedback(`u/${cleaned} is already taken. Choose another username.`);
        }
      });
    }, 240);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [username, authMode, checkUsernameAvailable]);

  const handleUsernameChange = (text: string) => {
    const normalized = text.replace(/\s+/g, '');
    setUsername(normalized);
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      if (authMode === 'login') {
        await signIn(email, password);
      } else {
        const cleanUser = normalizeUsernameInput(username);
        await signUp(email, password, cleanUser);
      }
      router.replace('/(tabs)/lost');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
      setIsSubmitting(false);
    }
  };

  const handleQuickDemoFill = async (demoEmail: string) => {
    setAuthMode('login');
    setEmail(demoEmail);
    setPassword('rnsit123');
    setErrorMsg(null);
  };

  const photoPanel = (
    <View
      style={[
        isDesktop ? styles.desktopPhotoColumn : styles.mobilePhotoStrip,
        {
          backgroundColor: colors.panel,
          borderColor: colors.border,
        },
      ]}
    >
      <SafeImage
        uri={LOGIN_HERO_IMAGE_URL}
        resizeMode="cover"
        style={styles.heroImage}
        containerStyle={styles.heroImage}
        fallbackLabel="RNSIT Campus Study Hall"
      />
      <View
        style={[
          styles.photoCaptionBar,
          {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.captionTitle, { color: colors.textPrimary, fontFamily: FONTS.semiBold }]}>
          RNS Institute of Technology, Bengaluru
        </Text>
        <Text style={[styles.captionSub, { color: colors.textSecondary, fontFamily: FONTS.regular }]}>
          Campus Lost and Found registry for students, faculty, and block offices.
        </Text>
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.page, { backgroundColor: colors.background }]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContainer,
          isDesktop ? styles.desktopSplit : styles.mobileStack,
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {!isDesktop ? photoPanel : null}

        <View
          style={[
            styles.formColumn,
            {
              paddingHorizontal: isDesktop ? 48 : 20,
              paddingVertical: isDesktop ? 44 : 24,
            },
          ]}
        >
          <View style={styles.formInner}>
            <View style={styles.topActionRow}>
              <View style={styles.brandBadgeRow}>
                <View style={[styles.brandSquare, { backgroundColor: colors.accent }]}>
                  <Feather name="compass" size={16} color={colors.accentTextOnFill} />
                </View>
                <Text
                  style={[
                    styles.brandName,
                    { color: colors.textPrimary, fontFamily: FONTS.bold },
                  ]}
                >
                  RNSIT Lost & Found
                </Text>
              </View>

              <Pressable
                onPress={() => void toggleTheme()}
                accessibilityLabel="Toggle Light or Dark mode"
                style={[
                  styles.themeToggle,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <Feather
                  name={themeMode === 'dark' ? 'sun' : 'moon'}
                  size={15}
                  color={colors.textPrimary}
                />
                <Text
                  style={[
                    styles.themeToggleText,
                    { color: colors.textSecondary, fontFamily: FONTS.medium },
                  ]}
                >
                  {themeMode === 'dark' ? 'Light' : 'Dark'}
                </Text>
              </Pressable>
            </View>

            <View style={styles.headingBlock}>
              <Text style={[styles.heading, { color: colors.textPrimary, fontFamily: FONTS.bold }]}>
                {authMode === 'login' ? 'Sign in to campus desk' : 'Create your campus account'}
              </Text>
              <Text
                style={[
                  styles.subheading,
                  { color: colors.textSecondary, fontFamily: FONTS.regular },
                ]}
              >
                {authMode === 'login'
                  ? 'Report missing belongings, browse items turned in across blocks, and coordinate safe returns.'
                  : 'Register with a unique username so classmates can tag and return items directly to you.'}
              </Text>
            </View>

            <View
              style={[
                styles.modeSwitcher,
                { backgroundColor: colors.panel, borderColor: colors.border },
              ]}
            >
              <Pressable
                onPress={() => {
                  setAuthMode('login');
                  setErrorMsg(null);
                }}
                style={[
                  styles.modeTab,
                  authMode === 'login'
                    ? { backgroundColor: colors.card, borderColor: colors.border }
                    : { borderColor: 'transparent' },
                ]}
              >
                <Text
                  style={[
                    styles.modeTabText,
                    {
                      color: authMode === 'login' ? colors.textPrimary : colors.textSecondary,
                      fontFamily: authMode === 'login' ? FONTS.semiBold : FONTS.medium,
                    },
                  ]}
                >
                  Sign In
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setAuthMode('signup');
                  setErrorMsg(null);
                }}
                style={[
                  styles.modeTab,
                  authMode === 'signup'
                    ? { backgroundColor: colors.card, borderColor: colors.border }
                    : { borderColor: 'transparent' },
                ]}
              >
                <Text
                  style={[
                    styles.modeTabText,
                    {
                      color: authMode === 'signup' ? colors.textPrimary : colors.textSecondary,
                      fontFamily: authMode === 'signup' ? FONTS.semiBold : FONTS.medium,
                    },
                  ]}
                >
                  Create Account
                </Text>
              </Pressable>
            </View>

            <Animated.View
              style={[
                styles.fieldsGroup,
                {
                  opacity: formAnim,
                  transform: [
                    {
                      translateY: formAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [6, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              {authMode === 'signup' ? (
                <View style={styles.fieldBlock}>
                  <Text style={[styles.label, { color: colors.textPrimary, fontFamily: FONTS.medium }]}>
                    Unique Username
                  </Text>
                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: colors.card,
                        borderColor:
                          usernameStatus === 'taken' || usernameStatus === 'invalid'
                            ? colors.danger
                            : usernameStatus === 'available'
                              ? colors.resolvedText
                              : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.prefixText,
                        { color: colors.textSecondary, fontFamily: FONTS.medium },
                      ]}
                    >
                      u/
                    </Text>
                    <TextInput
                      value={username}
                      onChangeText={handleUsernameChange}
                      autoCapitalize="none"
                      autoCorrect={false}
                      placeholder="rahul_cse"
                      placeholderTextColor={colors.textSecondary}
                      style={[
                        styles.textInput,
                        { color: colors.textPrimary, fontFamily: FONTS.regular },
                      ]}
                    />
                  </View>
                  <Text
                    style={[
                      styles.helperText,
                      {
                        color:
                          usernameStatus === 'taken' || usernameStatus === 'invalid'
                            ? colors.danger
                            : usernameStatus === 'available'
                              ? colors.resolvedText
                              : colors.textSecondary,
                        fontFamily:
                          usernameStatus === 'available' || usernameStatus === 'taken'
                            ? FONTS.medium
                            : FONTS.regular,
                      },
                    ]}
                  >
                    {usernameFeedback ||
                      'Spaces are removed automatically. Use letters, numbers, underscores, or dots.'}
                  </Text>
                </View>
              ) : null}

              <View style={styles.fieldBlock}>
                <Text style={[styles.label, { color: colors.textPrimary, fontFamily: FONTS.medium }]}>
                  Email Address
                </Text>
                <View
                  style={[
                    styles.inputBox,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                >
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    autoCorrect={false}
                    placeholder="student@rnsit.ac.in"
                    placeholderTextColor={colors.textSecondary}
                    style={[
                      styles.textInput,
                      { color: colors.textPrimary, fontFamily: FONTS.regular },
                    ]}
                  />
                </View>
              </View>

              <View style={styles.fieldBlock}>
                <Text style={[styles.label, { color: colors.textPrimary, fontFamily: FONTS.medium }]}>
                  Password
                </Text>
                <View
                  style={[
                    styles.inputBox,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                >
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    placeholder={authMode === 'signup' ? 'Minimum 6 characters' : 'Enter your password'}
                    placeholderTextColor={colors.textSecondary}
                    onSubmitEditing={() => void handleSubmit()}
                    style={[
                      styles.textInput,
                      { color: colors.textPrimary, fontFamily: FONTS.regular },
                    ]}
                  />
                  <Pressable onPress={() => setShowPassword((prev) => !prev)} hitSlop={8}>
                    <Feather
                      name={showPassword ? 'eye-off' : 'eye'}
                      size={16}
                      color={colors.textSecondary}
                    />
                  </Pressable>
                </View>
              </View>

              {errorMsg ? (
                <View
                  style={[
                    styles.errorBox,
                    {
                      backgroundColor: colors.dangerBg,
                      borderColor: colors.dangerBorder,
                    },
                  ]}
                >
                  <Feather name="alert-circle" size={15} color={colors.danger} />
                  <Text style={[styles.errorText, { color: colors.danger, fontFamily: FONTS.medium }]}>
                    {errorMsg}
                  </Text>
                </View>
              ) : null}

              <Pressable
                disabled={isSubmitting}
                onPress={() => void handleSubmit()}
                style={({ pressed }) => [
                  styles.submitBtn,
                  {
                    backgroundColor: colors.accent,
                    opacity: isSubmitting ? 0.65 : pressed ? 0.9 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.submitBtnText,
                    { color: colors.accentTextOnFill, fontFamily: FONTS.semiBold },
                  ]}
                >
                  {isSubmitting
                    ? authMode === 'login'
                      ? 'Signing in...'
                      : 'Creating account...'
                    : authMode === 'login'
                      ? 'Sign In'
                      : 'Create Account'}
                </Text>
              </Pressable>

              {!isSupabaseMode ? (
                <View
                  style={[
                    styles.demoCard,
                    {
                      backgroundColor: colors.panel,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.demoTitle,
                      { color: colors.textPrimary, fontFamily: FONTS.semiBold },
                    ]}
                  >
                    Offline campus store active
                  </Text>
                  <Text
                    style={[
                      styles.demoDesc,
                      { color: colors.textSecondary, fontFamily: FONTS.regular },
                    ]}
                  >
                    Create multiple accounts to test notifications and handoff chat, or fill a sample student account (password: rnsit123):
                  </Text>
                  <View style={styles.demoBtnRow}>
                    {DEMO_ACCOUNTS.map((demo) => (
                      <Pressable
                        key={demo.email}
                        onPress={() => void handleQuickDemoFill(demo.email)}
                        style={[
                          styles.demoBtn,
                          { backgroundColor: colors.card, borderColor: colors.border },
                        ]}
                      >
                        <Text
                          style={[
                            styles.demoBtnText,
                            { color: colors.textPrimary, fontFamily: FONTS.medium },
                          ]}
                        >
                          {demo.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}
            </Animated.View>
          </View>
        </View>

        {isDesktop ? photoPanel : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
  },
  desktopSplit: {
    flexDirection: 'row',
    minHeight: '100%',
  },
  mobileStack: {
    flexDirection: 'column',
  },
  formColumn: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  formInner: {
    width: '100%',
    maxWidth: 460,
    gap: 20,
  },
  topActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandSquare: {
    width: 30,
    height: 30,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 16,
  },
  themeToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  themeToggleText: {
    fontSize: 12,
  },
  headingBlock: {
    gap: 6,
  },
  heading: {
    fontSize: 26,
    lineHeight: 33,
    textAlign: 'left',
  },
  subheading: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'left',
  },
  modeSwitcher: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: RADII.sm,
    borderWidth: 1,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADII.xs,
    borderWidth: 1,
    alignItems: 'center',
  },
  modeTabText: {
    fontSize: 14,
  },
  fieldsGroup: {
    gap: 16,
  },
  fieldBlock: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    textAlign: 'left',
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 6,
  },
  prefixText: {
    fontSize: 14,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  helperText: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'left',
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
    lineHeight: 18,
  },
  submitBtn: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: RADII.sm,
    alignItems: 'center',
  },
  submitBtnText: {
    fontSize: 15,
  },
  demoCard: {
    borderWidth: 1,
    borderRadius: RADII.md,
    padding: 14,
    gap: 8,
    marginTop: 4,
  },
  demoTitle: {
    fontSize: 13,
    textAlign: 'left',
  },
  demoDesc: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'left',
  },
  demoBtnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  demoBtn: {
    borderWidth: 1,
    borderRadius: RADII.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  demoBtnText: {
    fontSize: 12,
  },
  desktopPhotoColumn: {
    width: '44%',
    minWidth: 340,
    borderLeftWidth: 1,
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  mobilePhotoStrip: {
    width: '100%',
    height: 180,
    borderBottomWidth: 1,
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  heroImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  photoCaptionBar: {
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 3,
  },
  captionTitle: {
    fontSize: 14,
    textAlign: 'left',
  },
  captionSub: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'left',
  },
});
