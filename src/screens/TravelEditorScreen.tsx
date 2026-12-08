import React from 'react';
import { Text, View } from 'react-native';
import ScreenContainer from '@/components/ScreenContainer';
import Button from '@/components/Button';

export default function TravelEditorScreen({ navigation }: any) {
  return (
    <ScreenContainer edges={['bottom']}>
      <View style={{ flex: 1, padding: 20, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ fontSize: 16, color: '#94A3B8', textAlign: 'center' }}>
          旅游编辑器正在开发中。\n\n目前请直接在 R2 的 data/travel.json 手动修改，或使用控制台首页的“导出”功能进行备份。
        </Text>
        <View style={{ marginTop: 30, width: '100%' }}>
          <Button label="返回" variant="ghost" onPress={() => navigation.goBack()} />
        </View>
      </View>
    </ScreenContainer>
  );
}
