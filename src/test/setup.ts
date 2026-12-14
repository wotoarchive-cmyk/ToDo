// Permette di eseguire l'intera suite in un fuso orario diverso: TEST_TZ=America/Los_Angeles npm test
if (process.env.TEST_TZ) process.env.TZ = process.env.TEST_TZ
