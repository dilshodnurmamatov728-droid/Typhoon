// Kutilmagan xato bo'lsa ilova yopilib qolmasdan, xato matnini ekranda ko'rsatadi
import { Component, ReactNode } from 'react';
import { Text, View } from 'react-native';

export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <View style={{ flex: 1, backgroundColor: '#0B0B0C', justifyContent: 'center', padding: 24 }}>
          <Text style={{ color: '#D4AF37', fontSize: 18, fontWeight: '800', marginBottom: 12 }}>Xato yuz berdi</Text>
          <Text style={{ color: '#FFFFFF', fontSize: 14 }} selectable>
            {String(this.state.error?.message ?? this.state.error)}
          </Text>
          <Text style={{ color: '#9A9A9F', fontSize: 12, marginTop: 12 }}>
            Shu ekranni screenshot qilib dasturchiga yuboring.
          </Text>
        </View>
      );
    }
    return this.props.children;
  }
}
