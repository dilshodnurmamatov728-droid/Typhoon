// Expo avval app.json ni o'qiydi, keyin shu faylga beradi.
// Vazifasi: google-services.json (Firebase, push uchun) papkada bo'lsagina ulaydi.
// Fayl hali yo'q bo'lsa ham build buzilmaydi — faqat push ishlamaydi.
const fs = require('fs');
const path = require('path');

module.exports = ({ config }) => {
  const hasFirebase = fs.existsSync(path.join(__dirname, 'google-services.json'));
  return {
    ...config,
    android: {
      ...config.android,
      ...(hasFirebase ? { googleServicesFile: './google-services.json' } : {}),
    },
  };
};
