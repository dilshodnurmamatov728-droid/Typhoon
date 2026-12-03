import { registerRootComponent } from 'expo';

// Haydovchi fon joylashuvi vazifasi ilova ishga tushishi bilan ro'yxatdan o'tishi SHART
// (ilova yopiq bo'lsa ham Android uni shu fayl orqali uyg'otadi).
import './src/lib/backgroundLocation';
import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
