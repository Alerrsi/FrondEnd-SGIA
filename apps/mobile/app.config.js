// google-services.json no va en el repo (es público): en EAS llega como variable de tipo archivo
// GOOGLE_SERVICES_JSON y en local se usa el archivo de esta carpeta, ignorado por git.
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './google-services.json',
  },
});
