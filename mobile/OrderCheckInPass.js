import React, { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

export default function OrderCheckInPass({ request, orderId }) {
  const [pass, setPass] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const uri = pass?.qrImage || pass?.qr_image;
  const checked = pass?.checkedInAt || pass?.checked_in_at;
  const expires = pass?.expiresAt || pass?.expires_at;

  async function openPass() {
    if (loading) return;
    setLoading(true);
    setError('');
    try {
      setPass(await request('/orders/' + orderId + '/check-in/pass', { method: 'POST' }));
    } catch (err) {
      setPass(null);
      setError(err.message || 'Không mở được mã check-in.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.card}>
      <Pressable accessibilityRole="button" style={styles.button} onPress={openPass} disabled={loading}>
        {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>{uri ? 'Tạo mã check-in mới' : 'Mở mã check-in'}</Text>}
      </Pressable>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {checked ? <Text style={styles.description}>Đã check-in lúc {new Date(checked).toLocaleString('vi-VN')}</Text> : null}
      {uri && (
        <>
          <Image source={{ uri }} style={styles.image} resizeMode="contain" accessibilityLabel="Mã QR check-in" />
          <Text selectable style={styles.description}>{pass.code}</Text>
          <Text style={styles.description}>Đưa mã cho đối tác. Mã có hiệu lực đến {new Date(expires).toLocaleTimeString('vi-VN')}.</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14, gap: 8, marginBottom: 14 },
  button: { backgroundColor: '#0A68FF', minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#FFFFFF', fontWeight: '800' },
  description: { textAlign: 'center', color: '#334155', fontSize: 13 },
  error: { color: '#B91C1C', fontSize: 13 },
  image: { width: 192, height: 192, alignSelf: 'center' },
});
