import React, { useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export default function OrderPdfActions({ request, orderId, orderCode }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const exporting = useRef(false);
  const isWeb = Platform.OS === 'web';
  const filename = 'VinTravel-' + (orderCode || orderId).replace(/[^a-zA-Z0-9-]/g, '') + '.pdf';

  async function exportPdf(share) {
    if (exporting.current) return;
    exporting.current = true;
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const bytes = await request('/orders/' + encodeURIComponent(orderId) + '/confirmation.pdf', { pdf: true });

      if (isWeb) {
        const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30_000);
        return;
      }

      if (share) {
        if (!await Sharing.isAvailableAsync()) throw new Error('Thiết bị chưa hỗ trợ chia sẻ tệp.');
        const file = new File(Paths.cache, filename);
        file.create({ overwrite: true });
        await file.write(bytes);
        await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Chia sẻ phiếu đặt chỗ' });
        return;
      }

      const folder = await Directory.pickDirectoryAsync();
      const file = folder.createFile(filename, 'application/pdf');
      await file.write(bytes);
      setNotice('Đã lưu phiếu PDF.');
    } catch (err) {
      if (!/cancel/i.test(err.code || '')) {
        setError(err.status ? err.message : 'Không xuất được phiếu PDF. Vui lòng thử lại.');
      }
    } finally {
      exporting.current = false;
      setBusy(false);
    }
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Phiếu đặt chỗ</Text>
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy}
          style={[styles.button, busy && styles.disabled]} onPress={() => exportPdf(false)}>
          <Text style={styles.buttonText}>Tải PDF</Text>
        </Pressable>
        {!isWeb && (
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy}
            style={[styles.button, busy && styles.disabled]} onPress={() => exportPdf(true)}>
            <Text style={styles.buttonText}>Chia sẻ PDF</Text>
          </Pressable>
        )}
        {busy && <ActivityIndicator color="#0A68FF" accessibilityLabel="Đang xuất phiếu PDF" />}
      </View>
      {notice ? <Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text> : null}
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14, gap: 10, marginBottom: 14 },
  title: { color: '#172B4D', fontSize: 16, fontWeight: '800' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  button: { minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 12, backgroundColor: '#EAF2FF' },
  buttonText: { color: '#074EBA', fontWeight: '800' },
  disabled: { opacity: 0.6 },
  notice: { color: '#166534' },
  error: { color: '#B91C1C' },
});
