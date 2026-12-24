import React, { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';

export type SupportedLang = 'en' | 'es' | 'fr' | 'ar' | 'he';

export interface MobileLanguageOption {
  code: SupportedLang;
  label: string;
  shortLabel: string;
  dir: 'ltr' | 'rtl';
}

export const MOBILE_LANGUAGES: MobileLanguageOption[] = [
  { code: 'en', label: 'English', shortLabel: 'EN', dir: 'ltr' },
  { code: 'es', label: 'Español', shortLabel: 'ES', dir: 'ltr' },
  { code: 'fr', label: 'Français', shortLabel: 'FR', dir: 'ltr' },
  { code: 'ar', label: 'العربية', shortLabel: 'عربي', dir: 'rtl' },
  { code: 'he', label: 'עברית', shortLabel: 'עב', dir: 'rtl' },
];

const LANG_STORAGE_KEY = 'kidditag_mobile_lang';

type TranslationDict = Record<string, string>;

const TRANSLATIONS: Record<SupportedLang, TranslationDict> = {
  en: {
    welcomeBack: 'Welcome back',
    loginSubtitle: 'Sign in to manage your children, smart tags, and emergency contacts.',
    email: 'Email',
    emailPlaceholder: 'parent@example.com',
    password: 'Password',
    passwordPlaceholder: 'Enter your password',
    forgotPassword: 'Forgot password?',
    signIn: 'Sign In',
    noAccount: "Don't have an account? ",
    createAccount: 'Create account',
    or: 'or',
    continueGoogle: 'Continue with Google',
    signUpGoogle: 'Sign up with Google',
    twoFactorTitle: 'Two-Factor Verification',
    twoFactorSubtitle: 'Enter the 6-digit code from your authenticator app.',
    sixDigitCode: '6-Digit Code',
    verifyAndSignIn: 'Verify & Sign In',
    backToSignIn: 'Back to Sign In',
    registerTitle: 'Create your account',
    registerSubtitle: 'Start protecting your family with KiddieTag smart safety tags.',
    firstName: 'First Name',
    lastName: 'Last Name',
    confirmPassword: 'Confirm Password',
    passwordMinHint: 'At least 6 characters',
    reenterPassword: 'Re-enter password',
    alreadyHaveAccount: 'Already have an account? ',
    signInLink: 'Sign in',
    accountCreated: 'Account Created',
    goToSignIn: 'Go to Sign In',
    resetTitle: 'Reset Password',
    resetSubtitle: 'Enter your email and we will send you a secure link to reset your password.',
    sendResetLink: 'Send Reset Link',
    recoverySent: 'Recovery Link Sent',
    returnToSignIn: 'Return to Sign In',
    selectLanguage: 'Select Language',
    errMissingCreds: 'Please enter your email and password.',
    errInvalidOtp: 'Please enter the 6-digit verification code.',
    errFillAll: 'Please fill in all required fields.',
    errPasswordShort: 'Password must be at least 6 characters.',
    errPasswordMismatch: 'Passwords do not match.',
    errEnterEmail: 'Please enter your account email.',
  },
  es: {
    welcomeBack: 'Bienvenido de nuevo',
    loginSubtitle: 'Inicia sesión para gestionar a tus hijos, etiquetas inteligentes y contactos de emergencia.',
    email: 'Correo electrónico',
    emailPlaceholder: 'padre@ejemplo.com',
    password: 'Contraseña',
    passwordPlaceholder: 'Introduce tu contraseña',
    forgotPassword: '¿Olvidaste tu contraseña?',
    signIn: 'Iniciar sesión',
    noAccount: '¿No tienes una cuenta? ',
    createAccount: 'Crear cuenta',
    or: 'o',
    continueGoogle: 'Continuar con Google',
    signUpGoogle: 'Registrarse con Google',
    twoFactorTitle: 'Verificación en dos pasos',
    twoFactorSubtitle: 'Introduce el código de 6 dígitos de tu aplicación autenticadora.',
    sixDigitCode: 'Código de 6 dígitos',
    verifyAndSignIn: 'Verificar e iniciar sesión',
    backToSignIn: 'Volver a iniciar sesión',
    registerTitle: 'Crea tu cuenta',
    registerSubtitle: 'Empieza a proteger a tu familia con las etiquetas inteligentes KiddieTag.',
    firstName: 'Nombre',
    lastName: 'Apellido',
    confirmPassword: 'Confirmar contraseña',
    passwordMinHint: 'Al menos 6 caracteres',
    reenterPassword: 'Vuelve a introducir la contraseña',
    alreadyHaveAccount: '¿Ya tienes una cuenta? ',
    signInLink: 'Iniciar sesión',
    accountCreated: 'Cuenta creada',
    goToSignIn: 'Ir a iniciar sesión',
    resetTitle: 'Restablecer contraseña',
    resetSubtitle: 'Introduce tu correo electrónico y te enviaremos un enlace seguro para restablecerla.',
    sendResetLink: 'Enviar enlace',
    recoverySent: 'Enlace enviado',
    returnToSignIn: 'Volver a iniciar sesión',
    selectLanguage: 'Seleccionar idioma',
    errMissingCreds: 'Por favor, introduce tu correo electrónico y contraseña.',
    errInvalidOtp: 'Por favor, introduce el código de 6 dígitos.',
    errFillAll: 'Por favor, completa todos los campos obligatorios.',
    errPasswordShort: 'La contraseña debe tener al menos 6 caracteres.',
    errPasswordMismatch: 'Las contraseñas no coinciden.',
    errEnterEmail: 'Por favor, introduce el correo de tu cuenta.',
  },
  fr: {
    welcomeBack: 'Bon retour',
    loginSubtitle: 'Connectez-vous pour gérer vos enfants, balises intelligentes et contacts d’urgence.',
    email: 'E-mail',
    emailPlaceholder: 'parent@exemple.fr',
    password: 'Mot de passe',
    passwordPlaceholder: 'Entrez votre mot de passe',
    forgotPassword: 'Mot de passe oublié ?',
    signIn: 'Se connecter',
    noAccount: 'Vous n’avez pas de compte ? ',
    createAccount: 'Créer un compte',
    or: 'ou',
    continueGoogle: 'Continuer avec Google',
    signUpGoogle: 'S’inscrire avec Google',
    twoFactorTitle: 'Vérification en deux étapes',
    twoFactorSubtitle: 'Entrez le code à 6 chiffres de votre application d’authentification.',
    sixDigitCode: 'Code à 6 chiffres',
    verifyAndSignIn: 'Vérifier et se connecter',
    backToSignIn: 'Retour à la connexion',
    registerTitle: 'Créer votre compte',
    registerSubtitle: 'Protégez votre famille avec les balises intelligentes KiddieTag.',
    firstName: 'Prénom',
    lastName: 'Nom',
    confirmPassword: 'Confirmer le mot de passe',
    passwordMinHint: 'Au moins 6 caractères',
    reenterPassword: 'Confirmez votre mot de passe',
    alreadyHaveAccount: 'Vous avez déjà un compte ? ',
    signInLink: 'Se connecter',
    accountCreated: 'Compte créé',
    goToSignIn: 'Aller à la connexion',
    resetTitle: 'Réinitialiser le mot de passe',
    resetSubtitle: 'Entrez votre e-mail pour recevoir un lien sécurisé de réinitialisation.',
    sendResetLink: 'Envoyer le lien',
    recoverySent: 'Lien envoyé',
    returnToSignIn: 'Retour à la connexion',
    selectLanguage: 'Choisir la langue',
    errMissingCreds: 'Veuillez entrer votre e-mail et votre mot de passe.',
    errInvalidOtp: 'Veuillez entrer le code de vérification à 6 chiffres.',
    errFillAll: 'Veuillez remplir tous les champs obligatoires.',
    errPasswordShort: 'Le mot de passe doit contenir au moins 6 caractères.',
    errPasswordMismatch: 'Les mots de passe ne correspondent pas.',
    errEnterEmail: 'Veuillez entrer l’adresse e-mail de votre compte.',
  },
  ar: {
    welcomeBack: 'مرحباً بعودتك',
    loginSubtitle: 'سجّل الدخول لإدارة أطفالك والبطاقات الذكية وجهات اتصال الطوارئ.',
    email: 'البريد الإلكتروني',
    emailPlaceholder: 'parent@example.com',
    password: 'كلمة المرور',
    passwordPlaceholder: 'أدخل كلمة المرور',
    forgotPassword: 'نسيت كلمة المرور؟',
    signIn: 'تسجيل الدخول',
    noAccount: 'ليس لديك حساب؟ ',
    createAccount: 'إنشاء حساب',
    or: 'أو',
    continueGoogle: 'المتابعة باستخدام Google',
    signUpGoogle: 'التسجيل باستخدام Google',
    twoFactorTitle: 'التحقق بخطوتين',
    twoFactorSubtitle: 'أدخل الرمز المكون من 6 أرقام من تطبيق المصادقة.',
    sixDigitCode: 'رمز من 6 أرقام',
    verifyAndSignIn: 'تحقق وسجّل الدخول',
    backToSignIn: 'العودة لتسجيل الدخول',
    registerTitle: 'إنشاء حسابك',
    registerSubtitle: 'ابدأ بحماية عائلتك مع بطاقات KiddieTag الذكية.',
    firstName: 'الاسم الأول',
    lastName: 'اسم العائلة',
    confirmPassword: 'تأكيد كلمة المرور',
    passwordMinHint: '6 أحرف على الأقل',
    reenterPassword: 'أعد إدخال كلمة المرور',
    alreadyHaveAccount: 'لديك حساب بالفعل؟ ',
    signInLink: 'تسجيل الدخول',
    accountCreated: 'تم إنشاء الحساب',
    goToSignIn: 'الانتقال لتسجيل الدخول',
    resetTitle: 'إعادة تعيين كلمة المرور',
    resetSubtitle: 'أدخل بريدك الإلكتروني وسنرسل لك رابطاً آمناً لإعادة تعيين كلمة المرور.',
    sendResetLink: 'إرسال رابط الاستعادة',
    recoverySent: 'تم إرسال الرابط',
    returnToSignIn: 'العودة لتسجيل الدخول',
    selectLanguage: 'اختر اللغة',
    errMissingCreds: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.',
    errInvalidOtp: 'يرجى إدخال رمز التحقق المكون من 6 أرقام.',
    errFillAll: 'يرجى تعبئة جميع الحقول المطلوبة.',
    errPasswordShort: 'يجب أن تكون كلمة المرور 6 أحرف على الأقل.',
    errPasswordMismatch: 'كلمتا المرور غير متطابقتين.',
    errEnterEmail: 'يرجى إدخال البريد الإلكتروني الخاص بحسابك.',
  },
  he: {
    welcomeBack: 'ברוכים השבים',
    loginSubtitle: 'התחברו כדי לנהל את הילדים, התגים החכמים ואנשי הקשר לחירום.',
    email: 'אימייל',
    emailPlaceholder: 'parent@example.com',
    password: 'סיסמה',
    passwordPlaceholder: 'הזינו סיסמה',
    forgotPassword: 'שכחת סיסמה?',
    signIn: 'התחברות',
    noAccount: 'אין לך חשבון? ',
    createAccount: 'יצירת חשבון',
    or: 'או',
    continueGoogle: 'המשך עם Google',
    signUpGoogle: 'הרשמה עם Google',
    twoFactorTitle: 'אימות דו-שלבי',
    twoFactorSubtitle: 'הזינו את הקוד בן 6 הספרות מאפליקציית האימות.',
    sixDigitCode: 'קוד בן 6 ספרות',
    verifyAndSignIn: 'אימות והתחברות',
    backToSignIn: 'חזרה להתחברות',
    registerTitle: 'יצירת חשבון',
    registerSubtitle: 'התחילו להגן על המשפחה עם תגי הבטיחות החכמים של KiddieTag.',
    firstName: 'שם פרטי',
    lastName: 'שם משפחה',
    confirmPassword: 'אימות סיסמה',
    passwordMinHint: 'לפחות 6 תווים',
    reenterPassword: 'הזינו שוב את הסיסמה',
    alreadyHaveAccount: 'כבר יש לך חשבון? ',
    signInLink: 'התחברות',
    accountCreated: 'החשבון נוצר',
    goToSignIn: 'מעבר להתחברות',
    resetTitle: 'איפוס סיסמה',
    resetSubtitle: 'הזינו את האימייל שלכם ונשלח קישור מאובטח לאיפוס הסיסמה.',
    sendResetLink: 'שלח קישור לאיפוס',
    recoverySent: 'הקישור נשלח',
    returnToSignIn: 'חזרה להתחברות',
    selectLanguage: 'בחירת שפה',
    errMissingCreds: 'אנא הזינו אימייל וסיסמה.',
    errInvalidOtp: 'אנא הזינו קוד אימות בן 6 ספרות.',
    errFillAll: 'אנא מלאו את כל שדות החובה.',
    errPasswordShort: 'הסיסמה חייבת להכיל לפחות 6 תווים.',
    errPasswordMismatch: 'הסיסמאות אינן תואמות.',
    errEnterEmail: 'אנא הזינו את כתובת האימייל של החשבון.',
  },
};

interface LanguageContextValue {
  lang: SupportedLang;
  currentOption: MobileLanguageOption;
  isRtl: boolean;
  setLanguage: (code: SupportedLang) => Promise<void>;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<SupportedLang>('en');

  useEffect(() => {
    (async () => {
      try {
        const saved = await SecureStore.getItemAsync(LANG_STORAGE_KEY);
        if (saved && MOBILE_LANGUAGES.some((l) => l.code === saved)) {
          setLang(saved as SupportedLang);
        }
      } catch {
        // Ignore storage read errors
      }
    })();
  }, []);

  const setLanguage = async (code: SupportedLang) => {
    setLang(code);
    try {
      await SecureStore.setItemAsync(LANG_STORAGE_KEY, code);
    } catch {
      // Ignore storage write errors
    }
  };

  const currentOption =
    MOBILE_LANGUAGES.find((l) => l.code === lang) || MOBILE_LANGUAGES[0];

  const t = (key: string) => TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.en[key] ?? key;

  return (
    <LanguageContext.Provider
      value={{
        lang,
        currentOption,
        isRtl: currentOption.dir === 'rtl',
        setLanguage,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
