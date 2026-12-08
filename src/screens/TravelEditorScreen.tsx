// src/screens/TravelEditorScreen.tsx
import React, { useEffect, useState } from 'react';
import { Text, View, ScrollView, Pressable, Modal, TextInput, Clipboard, Alert, Linking } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import ScreenContainer from '@/components/ScreenContainer';
import Button from '@/components/Button';
import Card from '@/components/Card';
import { useTravelStore } from '@/store/useTravelStore';
import type { RootStackParamList } from '@/types/navigation';

type Props = NativeStackScreenProps<RootStackParamList, 'TravelEditor'>;

const R2_CONSOLE_URL = 'https://dash.cloudflare.com/';

export function TravelEditorScreen({ navigation }: Props): React.JSX.Element {
  const destinations = useTravelStore((s) => s.destinations) || [];
  const hydrateDestinations = useTravelStore((s) => s.hydrateDestinations);
  
  const [jsonModalVisible, setJsonModalVisible] = useState(false);
  const [jsonString, setJsonString] = useState('');

  // 进页面时，顺便刷新一次 R2 数据
  useEffect(() => {
    void hydrateDestinations();
  }, []);

  // 🔥 导出当前数据为 JSON 并复制
  const handleExportJson = () => {
    const data = { destinations };
    const json = JSON.stringify(data, null, 2);
    setJsonString(json);
    setJsonModalVisible(true);
  };

  // 🔥 复制并跳转 R2
  const copyAndOpenR2 = () => {
    Clipboard.setString(jsonString);
    setJsonModalVisible(false);
    Alert.alert(
      '内容已复制',
      '请前往 R2 控制台，覆盖 data/travel.json。\n\n（点击“打开 R2”会自动跳转到浏览器）',
      [
        { text: '留在 App', style: 'cancel' },
        { text: '打开 R2', onPress: () => void Linking.openURL(R2_CONSOLE_URL) },
      ]
    );
  };

  return (
    <ScreenContainer padded={false} edges={['bottom']}>
      <ScrollView className="flex-1 p-4">
        
        {/* 顶部说明 */}
        <Card className="bg-primary/10 border-primary/20 mb-4">
          <View className="flex-row items-center mb-2">
            <Ionicons name="information-circle" size={20} color="#2563EB" />
            <Text className="ml-2 text-sm font-bold text-primary">旅游数据管理</Text>
          </View>
          <Text className="text-xs text-muted dark:text-dark-muted leading-5 mb-2">
            当前页面显示的是从 R2 拉取的最新数据。要新增地点，请导出 JSON 后在 R2 控制台修改。
          </Text>
          <Button 
            label="导出当前旅游数据并复制" 
            icon="copy" 
            onPress={handleExportJson} 
          />
        </Card>

        <Text className="text-sm font-bold text-text dark:text-dark-text mb-3">
          当前已加载 {destinations.length} 个地点：
        </Text>

        {destinations.map((dest) => (
          <View 
            key={dest.id} 
            className="mb-3 p-4 bg-card dark:bg-dark-card rounded-xl border border-border dark:border-dark-border"
          >
            <View className="flex-row items-center justify-between mb-1">
              <Text className="text-base font-bold text-text dark:text-dark-text">
                {dest.city} · {dest.country}
              </Text>
              <View className="px-2 py-1 rounded bg-secondary/15">
                <Text className="text-[10px] font-bold text-secondary">
                  {dest.type === 'nearby' ? '周边' : dest.type === 'domestic' ? '国内' : '国际'}
                </Text>
              </View>
            </View>
            
            <Text className="text-xs text-muted dark:text-dark-muted mb-2 leading-5">
              {dest.description}
            </Text>
            
            <View className="flex-row items-center justify-between border-t border-border dark:border-dark-border pt-2 mt-1">
              <Text className="text-xs text-warning font-bold">
                💰 {dest.price} 金币 / ⏱ {dest.durationHours}h
              </Text>
              <Text className="text-xs text-primary">
                照片池: {dest.spots?.length || 0} 张
              </Text>
            </View>
          </View>
        ))}

        <View className="mt-8">
          <Button label="返回控制台" variant="ghost" onPress={() => navigation.goBack()} />
        </View>
      </ScrollView>

      {/* 导出 JSON 弹窗 */}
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
              <Text style={{ color: '#F59E0B', fontSize: 12 }}>
                请覆盖 R2 上的这个文件：data/travel.json
              </Text>
            </View>

            <View style={{ flex: 1, backgroundColor: '#0F172A', borderRadius: 8, marginBottom: 12 }}>
              <TextInput
                multiline
                editable={false}
                value={jsonString}
                style={{ color: '#CBD5E1', fontSize: 12, padding: 10, flex: 1, textAlignVertical: 'top' }}
              />
            </View>

            <Button label="复制并跳转 R2" icon="copy" variant="primary" onPress={copyAndOpenR2} />
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

export default TravelEditorScreen;
