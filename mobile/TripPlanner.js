import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import ArDirections, { supportsArDirections } from './ArDirections';
import { getCoordinates } from './geo';

const publicId = (value) => value?.publicId || value?.public_id;

export default function TripPlanner({ request, orders, initialId, onBack, onOpenOrder, openDirections }) {
  const [id, setId] = useState(initialId || '');
  const [plans, setPlans] = useState(null);
  const [trip, setTrip] = useState(null);
  const [title, setTitle] = useState('');
  const [day, setDay] = useState('1');
  const [activity, setActivity] = useState('');
  const [orderId, setOrderId] = useState('');
  const [selectOrders, setSelectOrders] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const validDay = /^([1-9]|[12][0-9]|30)$/.test(day);
  const current = publicId(trip) === id ? trip : null;

  useEffect(() => {
    let active = true;
    setError('');
    setTrip(null);
    setTitle('');
    setActivity('');
    setOrderId('');
    setSelectOrders(false);
    setDeleteConfirm(false);
    request(id ? '/trips/' + id : '/trips').then((value) => {
      if (!active) return;
      if (id) {
        setTrip(value);
        setTitle(value.title);
      } else setPlans(value);
    }).catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [id, request]);

  async function change(action) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message || 'Không lưu được thay đổi.');
    } finally {
      setBusy(false);
    }
  }

  function action(label, handler, disabled = false, secondary = false) {
    return (
      <Pressable accessibilityRole="button" onPress={handler} disabled={disabled}
        style={[styles.button, secondary && styles.soft, disabled && styles.disabled]}>
        <Text style={[styles.buttonText, secondary && styles.softText]}>{label}</Text>
      </Pressable>
    );
  }

  const stopDay = (stop) => stop.dayNumber ?? stop.day_number;
  const days = [...new Set(current?.stops.map(stopDay))];
  const eligibleOrders = orders.filter((order) => order.status !== 'cancelled');
  const picked = eligibleOrders.find((order) => publicId(order) === orderId);

  return (
    <>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        {action(id ? '‹ Tất cả lịch trình' : '‹ Tài khoản', id ? () => setId('') : onBack, false, true)}
        <Text style={styles.heading}>Lịch trình của tôi</Text>
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        {!id ? (
          <>
            <TextInput accessibilityLabel="Tên lịch trình mới" placeholder="Tên lịch trình mới"
              style={styles.input} maxLength={120} value={title} onChangeText={setTitle} />
            {action('Tạo lịch trình', () => change(async () => {
              const value = await request('/trips', { method: 'POST', body: { title: title.trim() } });
              setId(publicId(value));
            }), busy || !title.trim())}
            {!plans && !error ? <ActivityIndicator /> : null}
            {plans?.length === 0 ? <Text style={styles.help}>Tạo lịch trình hoặc lưu gợi ý từ trợ lý AI.</Text> : null}
            {plans?.map((plan) => (
              <Pressable accessibilityRole="button" key={publicId(plan)} style={styles.card} onPress={() => setId(publicId(plan))}>
                <Text style={styles.title}>{plan.title}</Text>
              </Pressable>
            ))}
          </>
        ) : current ? (
          <>
            <Text style={styles.fieldLabel}>Tên lịch trình</Text>
            <TextInput accessibilityLabel="Tên lịch trình" placeholder="Tên lịch trình" value={title}
              onChangeText={setTitle} maxLength={120} style={styles.input} />
            {action('Lưu tên', () => change(async () => {
              setTrip(await request('/trips/' + id, { method: 'PUT', body: { title: title.trim() } }));
            }), busy || !title.trim() || current.title === title.trim(), true)}
            <View style={styles.card}>
              <Text style={styles.title}>Thêm vào lịch</Text>
              <Text style={styles.fieldLabel}>Ngày thứ</Text>
              <TextInput accessibilityLabel="Ngày thứ" placeholder="Ngày thứ" value={day} onChangeText={setDay}
                keyboardType="number-pad" maxLength={2} style={styles.input} />
              {action(picked ? (picked.serviceName || picked.service_name) : 'Chọn đơn đặt chỗ', () => setSelectOrders((value) => !value), busy, true)}
              {selectOrders ? (
                <View style={styles.stack}>
                  {action('Nhập hoạt động riêng', () => { setOrderId(''); setSelectOrders(false); }, false, true)}
                  {eligibleOrders.length === 0 && <Text style={styles.help}>Bạn chưa có đơn để thêm.</Text>}
                  {eligibleOrders.map((order) => (
                    <Pressable accessibilityRole="button" key={publicId(order)} style={styles.card}
                      onPress={() => { setOrderId(publicId(order)); setSelectOrders(false); }}>
                      <Text style={styles.title}>{order.serviceName || order.service_name}</Text>
                      <Text style={styles.help}>{order.orderCode || order.order_code}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
              {!orderId && <TextInput accessibilityLabel="Tên hoạt động" placeholder="Tên hoạt động" value={activity}
                onChangeText={setActivity} style={styles.input} maxLength={650} />}
              {action('Thêm vào lịch', () => change(async () => {
                setTrip(await request('/trips/' + id + '/stops', {
                  method: 'POST', body: { day_number: Number(day), title: activity.trim(), order_id: orderId || null },
                }));
                setActivity('');
                setOrderId('');
              }), busy || !validDay || (!orderId && !activity.trim()))}
            </View>
            {days.map((number) => (
              <View key={number} style={styles.card}>
                <Text style={styles.title}>Ngày {number}</Text>
                {current.stops.filter((stop) => stopDay(stop) === number).map((stop) => {
                  const coords = getCoordinates(stop);
                  const linkedOrder = stop.orderPublicId || stop.order_public_id;
                  return (
                    <View key={stop.key} style={styles.stop}>
                      <Text style={styles.body}>{stop.title}</Text>
                      <View style={styles.actions}>
                        {linkedOrder && action('Chi tiết đơn', () => onOpenOrder({ public_id: linkedOrder }), busy, true)}
                        {coords && action(supportsArDirections ? 'Chỉ hướng AR' : 'Chỉ đường',
                          () => supportsArDirections ? setTarget({ coords, name: stop.title }) : openDirections(coords), busy, true)}
                        {action('Xóa mục', () => change(async () => {
                          setTrip(await request('/trips/' + id + '/stops/' + stop.key, { method: 'DELETE' }));
                        }), busy, true)}
                      </View>
                    </View>
                  );
                })}
              </View>
            ))}
            {deleteConfirm ? (
              <View style={styles.card}>
                <Text style={styles.error}>Xóa lịch trình này và toàn bộ hoạt động đã lưu?</Text>
                <View style={styles.actions}>
                  {action('Hủy', () => setDeleteConfirm(false), busy, true)}
                  {action('Xác nhận xóa', () => change(async () => {
                    await request('/trips/' + id, { method: 'DELETE' });
                    setId('');
                  }), busy)}
                </View>
              </View>
            ) : action('Xóa lịch trình', () => setDeleteConfirm(true), busy, true)}
          </>
        ) : !error ? <ActivityIndicator /> : null}
      </ScrollView>
      {target && <ArDirections destination={target.coords} name={target.name}
        onClose={() => setTarget(null)} onOpenMaps={() => openDirections(target.coords)} />}
    </>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48, gap: 12 },
  heading: { color: '#0F172A', fontSize: 24, fontWeight: '800' },
  title: { color: '#0F172A', fontSize: 16, fontWeight: '700' },
  help: { color: '#475569', fontSize: 13 },
  fieldLabel: { color: '#334155', fontSize: 13, fontWeight: '700' },
  body: { color: '#0F172A', fontSize: 14, lineHeight: 21 },
  error: { color: '#B91C1C', paddingVertical: 6 },
  stack: { gap: 8 },
  card: { gap: 10, padding: 13, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 14 },
  input: { padding: 11, borderRadius: 10, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#FFFFFF', color: '#0F172A' },
  button: { minHeight: 44, paddingHorizontal: 11, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0A68FF', borderRadius: 10 },
  buttonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  soft: { backgroundColor: '#E8F1FF' },
  softText: { color: '#003399' },
  disabled: { opacity: 0.55 },
  stop: { gap: 8, paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
});
