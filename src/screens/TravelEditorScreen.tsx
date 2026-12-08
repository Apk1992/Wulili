// src/screens/TravelEditorScreen.tsx
import React, { useEffect, useState } from 'react';
import { 
  Text, View, ScrollView, Pressable, Modal, TextInput, 
  Clipboard, Alert, Linking, KeyboardAvoidingView, Platform 
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import ScreenContainer from '@/components/ScreenContainer';
import Button from '@/components/Button';
import Card from '@/components/Card';
import { useTravelStore } from '@/store/useTravelStore';
import type { TravelDestination, TravelSpot } from '@/data/travelConfig';
import type { RootStackParamList } from '@/types/navigation';

type Props = NativeStackScreenProps<RootStackParamList, 'TravelEditor'>;

const R2_CONSOLE_URL = 'https://dash.cloudflare.com/';

export function TravelEditorScreen({ navigation }: Props): React.JSX.Element {
  const storeDestinations = useTravelStore((s) => s.destinations) || [];
  
  // 🔥 本地状态：用来编辑，不直接改 Store
  const [destinations, setDestinations] = useState<TravelDestination[]>([]);

  // 弹窗控制
  const [jsonModalVisible, setJsonModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [spotModalVisible, setSpotModalVisible] = useState(false);
  
  // 当前正在编辑的数据
  const [editingIndex, setEditingIndex] = useState<number>(-1);
  const [editingDest, setEditingDest] = useState<TravelDestination | null>(null);
  const [jsonString, setJsonString] = useState('');

  // 初始化数据
  useEffect(() => {
    setDestinations(JSON.parse(JSON.stringify(storeDestinations))); // 深拷贝
  }, [storeDestinations]);

  // 保存当前编辑的数据到本地
  const saveEditedDest = () => {
    if (!editingDest || editingIndex < 0) return;
    const newDests = [...destinations];
    newDests[editingIndex] = editingDest;
    setDestinations(newDests);
    setEditModalVisible(false);
  };

  // 新增一个地点
  const addNewDest = () => {
    const newDest: TravelDestination = {
      id: `custom_${Date.now()}`,
      city: '新城市',
      country: '国家',
      type: 'domestic',
      price: 1000,
      durationHours: 12,
      description: '这里写描述...',
      spots: [],
    };
    setDestinations([...destinations, newDest]);
    setEditingIndex(destinations.length);
    setEditingDest(newDest);
    setEditModalVisible(true);
  };

  // 删除一个地点
  const deleteDest = (index: number) => {
    Alert.alert('删除地点', '确定要删除这个地点吗？此操作不可逆。', [
      { text: '取消', style: 'cancel' },
      { text: '删除', style: 'destructive', onPress: () => {
        const newDests = destinations.filter((_, i) => i !== index);
        setDestinations(newDests);
      }}
    ]);
  };

  // 导出当前数据为 JSON
  const handleExportJson = () => {
    const data = { destinations };
    const json = JSON.stringify(data, null, 2);
    setJsonString(json);
    setJsonModalVisible(true);
  };

  // 复制并跳转 R2
  const copyAndOpenR2 = () => {
    Clipboard.setString(jsonString);
    setJsonModalVisible(false);
    Alert.alert('内容已复制', '请前往 R2 覆盖 data/travel.json 文件。', [
      { text: '留在 App', style: 'cancel' },
      { text: '打开 R2', onPress: () => void Linking.openURL(R2_CONSOLE_URL) },
    ]);
  };

  return (
    <ScreenContainer padded={false} edges={['bottom']}>
      <ScrollView className="flex-1 p-4">
        
        <Card className="bg-primary/10 border-primary/20 mb-4">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center">
              <Ionicons name="map" size={20} color="#2563EB" />
              <Text className="ml-2 text-sm font-bold text-primary">旅游地点管理</Text>
            </View>
            <Button label="新增地点" size="sm" variant="primary" onPress={addNewDest} />
          </View>
          <Text className="text-xs text-muted mb-3">编辑完成后，请导出 JSON 去 R2 覆盖。</Text>
          <Button label="导出完整旅游数据" icon="download" onPress={handleExportJson} />
        </Card>

        {destinations.map((dest, index) => (
          <View key={dest.id} className="mb-3 p-4 bg-card dark:bg-dark-card rounded-xl border border-border dark:border-dark-border">
            <View className="flex-row items-center justify-between mb-1">
              <Text className="text-base font-bold text-text dark:text-dark-text">{dest.city} · {dest.country}</Text>
              <Pressable onPress={() => deleteDest(index)} className="p-1">
                <Ionicons name="trash-outline" size={18} color="#EF4444" />
              </Pressable>
            </View>
            <Text className="text-xs text-muted mb-2" numberOfLines={2}>{dest.description}</Text>
            
            <View className="flex-row items-center justify-between mt-2 pt-2 border-t border-border dark:border-dark-border">
              <Pressable 
                onPress={() => { setEditingIndex(index); setEditingDest(dest); setEditModalVisible(true); }}
                className="flex-row items-center"
              >
                <Ionicons name="pencil" size={14} color="#2563EB" />
                <Text className="ml-1 text-xs text-primary font-bold">编辑基础信息</Text>
              </Pressable>
              
              <Pressable 
                onPress={() => { setEditingIndex(index); setEditingDest(dest); setSpotModalVisible(true); }}
                className="flex-row items-center"
              >
                <Ionicons name="images" size={14} color="#F59E0B" />
                <Text className="ml-1 text-xs text-warning font-bold">管理照片池 ({dest.spots?.length || 0})</Text>
              </Pressable>
            </View>
          </View>
        ))}

        <View className="mt-8 mb-12">
          <Button label="返回控制台" variant="ghost" onPress={() => navigation.goBack()} />
        </View>
      </ScrollView>

      {/* 1. 编辑基础信息弹窗 */}
      <Modal visible={editModalVisible} transparent animationType="slide">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ width: '90%', backgroundColor: '#1E293B', borderRadius: 16, padding: 20 }}>
            <Text style={{ color: '#FFF', fontSize: 18, fontWeight: 'bold', marginBottom: 12 }}>编辑地点信息</Text>
            
            {editingDest && (
              <ScrollView style={{ maxHeight: 400 }}>
                <Text className="text-xs text-muted mb-1">城市名</Text>
                <TextInput value={editingDest.city} onChangeText={(t) => setEditingDest({...editingDest, city: t})} className="bg-[#0F172A] text-white p-2 rounded-lg mb-3" />

                <Text className="text-xs text-muted mb-1">国家</Text>
                <TextInput value={editingDest.country} onChangeText={(t) => setEditingDest({...editingDest, country: t})} className="bg-[#0F172A] text-white p-2 rounded-lg mb-3" />

                <Text className="text-xs text-muted mb-1">类型 (nearby, domestic, international)</Text>
                <TextInput value={editingDest.type} onChangeText={(t) => setEditingDest({...editingDest, type: t as any})} className="bg-[#0F172A] text-white p-2 rounded-lg mb-3" />

                <View className="flex-row justify-between mb-3">
                  <View style={{ width: '48%' }}>
                    <Text className="text-xs text-muted mb-1">价格 (金币)</Text>
                    <TextInput value={String(editingDest.price)} keyboardType="numeric" onChangeText={(t) => setEditingDest({...editingDest, price: Number(t)||0})} className="bg-[#0F172A] text-white p-2 rounded-lg" />
                  </View>
                  <View style={{ width: '48%' }}>
                    <Text className="text-xs text-muted mb-1">时长 (小时)</Text>
                    <TextInput value={String(editingDest.durationHours)} keyboardType="numeric" onChangeText={(t) => setEditingDest({...editingDest, durationHours: Number(t)||0})} className="bg-[#0F172A] text-white p-2 rounded-lg" />
                  </View>
                </View>

                <Text className="text-xs text-muted mb-1">描述文案</Text>
                <TextInput value={editingDest.description} multiline onChangeText={(t) => setEditingDest({...editingDest, description: t})} className="bg-[#0F172A] text-white p-2 rounded-lg mb-3 h-20" style={{ textAlignVertical: 'top' }} />
              </ScrollView>
            )}

            <View className="flex-row gap-3 mt-4">
              <View style={{ flex: 1 }}><Button label="取消" variant="ghost" onPress={() => setEditModalVisible(false)} /></View>
              <View style={{ flex: 1 }}><Button label="保存" variant="primary" onPress={saveEditedDest} /></View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 2. 管理照片池弹窗 */}
      <Modal visible={spotModalVisible} transparent animationType="slide">
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ width: '92%', height: '80%', backgroundColor: '#1E293B', borderRadius: 16, padding: 20 }}>
            <View className="flex-row justify-between items-center mb-4">
              <Text style={{ color: '#FFF', fontSize: 18, fontWeight: 'bold' }}>管理 {editingDest?.city} 的照片</Text>
              <Pressable onPress={() => setSpotModalVisible(false)}>
                <Ionicons name="close-circle" size={28} color="#94A3B8" />
              </Pressable>
            </View>

            <ScrollView className="flex-1">
              {editingDest?.spots.map((spot, idx) => (
                <View key={spot.id} className="mb-3 p-3 bg-[#0F172A] rounded-lg border border-[#334155]">
                  <TextInput value={spot.name} onChangeText={(t) => {
                    const newSpots = [...editingDest.spots];
                    newSpots[idx].name = t;
                    setEditingDest({...editingDest, spots: newSpots});
                  }} className="text-white font-bold text-base mb-2 border-b border-[#334155] pb-1" placeholder="照片名字" placeholderTextColor="#64748B" />
                  
                  <TextInput value={spot.image} onChangeText={(t) => {
                    const newSpots = [...editingDest.spots];
                    newSpots[idx].image = t;
                    setEditingDest({...editingDest, spots: newSpots});
                  }} className="text-primary text-xs mb-2" placeholder="图片路径 (images/travel/...)" placeholderTextColor="#64748B" />
                  
                  <TextInput value={spot.description} multiline onChangeText={(t) => {
                    const newSpots = [...editingDest.spots];
                    newSpots[idx].description = t;
                    setEditingDest({...editingDest, spots: newSpots});
                  }} className="text-muted text-xs h-10" placeholder="照片描述" placeholderTextColor="#64748B" style={{ textAlignVertical: 'top' }} />

                  <Pressable onPress={() => {
                    const newSpots = editingDest.spots.filter((_, i) => i !== idx);
                    setEditingDest({...editingDest, spots: newSpots});
                  }} className="mt-2 flex-row items-center justify-end">
                    <Ionicons name="trash" size={14} color="#EF4444" />
                    <Text className="text-danger text-xs ml-1">删除这张照片</Text>
                  </Pressable>
                </View>
              ))}
            </ScrollView>

            <View className="mt-4">
              <Button label="添加一张新照片" icon="add-circle" variant="primary" onPress={() => {
                if (!editingDest) return;
                const newSpot: TravelSpot = { id: `spot_${Date.now()}`, name: '新照片', image: 'images/travel/xxx.png', description: '描述...' };
                setEditingDest({...editingDest, spots: [...editingDest.spots, newSpot]});
              }} />
            </View>
          </View>
        </View>
      </Modal>

      {/* 3. 导出 JSON 弹窗 */}
      <Modal visible={jsonModalVisible} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ width: '92%', height: '75%', backgroundColor: '#1E293B', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#334155' }}>
            <View className="flex-row justify-between items-center mb-2">
              <Text style={{ color: '#F8FAFC', fontSize: 16, fontWeight: 'bold' }}>导出：旅游地点与照片</Text>
              <Pressable onPress={() => setJsonModalVisible(false)}>
                <Ionicons name="close-circle" size={24} color="#94A3B8" />
              </Pressable>
            </View>
            <View className="bg-warning/15 px-3 py-2 rounded-lg mb-3">
              <Text style={{ color: '#F59E0B', fontSize: 12 }}>请覆盖 R2 上的 data/travel.json</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: '#0F172A', borderRadius: 8, marginBottom: 12 }}>
              <TextInput multiline editable={false} value={jsonString} style={{ color: '#CBD5E1', fontSize: 12, padding: 10, flex: 1, textAlignVertical: 'top' }} />
            </View>
            <Button label="复制并跳转 R2" icon="copy" variant="primary" onPress={copyAndOpenR2} />
          </View>
        </View>
      </Modal>

    </ScreenContainer>
  );
}

export default TravelEditorScreen;
