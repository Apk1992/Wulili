// src/screens/NoteReaderScreen.tsx
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View, ActivityIndicator, Image, Dimensions } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import Ionicons from 'react-native-vector-icons/Ionicons';

import ScreenContainer from '@/components/ScreenContainer';
import NoteRenderer from '@/components/NoteRenderer';
import { humanizeFileName } from '@/utils/format';
import type { RootStackParamList } from '@/types/navigation';

type Props = NativeStackScreenProps<RootStackParamList, 'NoteReader'>;

const R2_BASE_URL = 'https://pub-daee64ddf4df4b6e8f58100ed89fd6d2.r2.dev';
const { width: SCREEN_WIDTH } = Dimensions.get('window');

// 🔥 强制识别图片后缀
const isImageFile = (filename: string) => /\.(jpg|jpeg|png|webp|gif)$/i.test(filename);

function encodeR2Url(path: string): string {
  return path.split('/').map(encodeURIComponent).join('/');
}

export function NoteReaderScreen({ route, navigation }: Props): React.JSX.Element {
  const { path, displayName } = route.params;
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // 判断当前是不是图片
  const isImage = isImageFile(path);
  const imageUrl = `${R2_BASE_URL}/${encodeR2Url(path)}`;

  useEffect(() => {
    // 🔥 核心修复：如果是图片，根本不需要去 fetch 文本！
    if (isImage) {
      setLoading(false);
      return;
    }

    let isMounted = true;
    const fetchText = async () => {
      try {
        const url = `${R2_BASE_URL}/${encodeR2Url(path)}?t=${Date.now()}`;
        const res = await fetch(url, {
          headers: { 'Cache-Control': 'no-cache' },
        });
        
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        
        const text = await res.text();
        if (isMounted) setContent(text);
      } catch (err: any) {
        if (isMounted) setError(err.message || '网络错误');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchText();
    return () => { isMounted = false; };
  }, [path, isImage]);

  return (
    <ScreenContainer padded={false} edges={['bottom']}>
      <View className="px-4 pt-3 pb-2 border-b border-border dark:border-dark-border">
        <View className="flex-row items-center">
          <Pressable onPress={() => navigation.goBack()} className="p-1 rounded-full active:opacity-60">
            <Ionicons name="chevron-back" size={22} color="#2563EB" />
          </Pressable>
          <View className="ml-2 flex-1">
            <Text className="text-base font-semibold text-text dark:text-dark-text" numberOfLines={1}>
              {humanizeFileName(displayName)}
            </Text>
          </View>
        </View>
      </View>

      <View className="flex-1">
        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#2563EB" />
            <Text className="mt-4 text-muted">正在加载…</Text>
          </View>
        ) : error ? (
          <View className="flex-1 items-center justify-center px-4">
            <Ionicons name="warning" size={40} color="#EF4444" />
            <Text className="mt-4 text-danger font-medium">{error}</Text>
            <Text className="mt-2 text-muted text-xs">请检查网络连接</Text>
          </View>
        ) : isImage ? (
          // 🔥 图片模式：直接渲染图片
          <View className="flex-1 items-center justify-center bg-black/5 dark:bg-black/40">
            <Image
              source={{ uri: imageUrl }}
              style={{ width: SCREEN_WIDTH, height: '100%' }}
              resizeMode="contain"
            />
          </View>
        ) : (
          // 🔥 文本模式：正常渲染文字
          <NoteRenderer content={content} />
        )}
      </View>
    </ScreenContainer>
  );
}

export default NoteReaderScreen;
