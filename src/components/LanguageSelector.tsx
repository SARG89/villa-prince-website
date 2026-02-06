import { useState } from 'react';
import { Globe, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Language, languageNames } from '../utils/translations';

interface LanguageSelectorProps {
  currentLanguage: Language;
  onLanguageChange: (lang: Language) => void;
  variant?: 'nav' | 'footer';
}

export function LanguageSelector({ 
  currentLanguage, 
  onLanguageChange,
  variant = 'nav' 
}: LanguageSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  const languages: Language[] = ['en', 'sn', 'nd'];

  const handleSelect = (lang: Language) => {
    onLanguageChange(lang);
    setIsOpen(false);
  };

  if (variant === 'footer') {
    return (
      <div className="flex items-center gap-3">
        <Globe className="w-5 h-5 text-gray-400" />
        <div className="flex gap-2">
          {languages.map((lang) => (
            <button
              key={lang}
              onClick={() => onLanguageChange(lang)}
              className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                currentLanguage === lang
                  ? 'bg-[#C9A45C] text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {languageNames[lang]}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 backdrop-blur-sm hover:bg-white/20 transition-colors text-white"
      >
        <Globe className="w-4 h-4" />
        <span className="text-sm font-medium">{languageNames[currentLanguage]}</span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-40"
              onClick={() => setIsOpen(false)}
            />

            {/* Dropdown */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden z-50"
            >
              {languages.map((lang) => (
                <button
                  key={lang}
                  onClick={() => handleSelect(lang)}
                  className={`w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors ${
                    currentLanguage === lang ? 'bg-[#C9A45C]/10' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{getFlagEmoji(lang)}</span>
                    <span className={`text-sm font-medium ${
                      currentLanguage === lang ? 'text-[#C9A45C]' : 'text-gray-700'
                    }`}>
                      {languageNames[lang]}
                    </span>
                  </div>
                  {currentLanguage === lang && (
                    <Check className="w-4 h-4 text-[#C9A45C]" />
                  )}
                </button>
              ))}

              <div className="px-4 py-2 bg-gray-50 border-t border-gray-200">
                <p className="text-xs text-gray-500">
                  🇿🇼 Zimbabwe Languages
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function getFlagEmoji(lang: Language): string {
  switch (lang) {
    case 'en':
      return '🇬🇧'; // English - UK flag
    case 'sn':
      return '🇿🇼'; // Shona - Zimbabwe flag
    case 'nd':
      return '🇿🇼'; // Ndebele - Zimbabwe flag
    default:
      return '🌍';
  }
}
