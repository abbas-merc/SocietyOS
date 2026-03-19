import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useChatMessages, useSendMessage } from '@/hooks/resident/useCommunity';
import { useAuthStore } from '@/store/authStore';
import { useReadStore } from '@/store/readStore';
import { supabase } from '@/services/supabase';
import { ChevronLeft } from 'lucide-react-native';
import { useQueryClient } from '@tanstack/react-query';

export default function ChatScreen() {
  const { threadId } = useLocalSearchParams<{ threadId: string }>();
  const user = useAuthStore((s) => s.user);
  const router = useRouter();
  const queryClient = useQueryClient();
  const markThreadRead = useReadStore((state) => state.markThreadRead);
  const { data: messages = [], isLoading, refetch } = useChatMessages(threadId ?? '');
  const sendMessage = useSendMessage(threadId ?? '');
  const [text, setText] = useState('');
  const flatListRef = useRef<FlatList>(null);

  // Mark this thread as read and refresh unread badge
  useEffect(() => {
    if (!threadId || !user?.id) return;
    markThreadRead(threadId as string);
    queryClient.invalidateQueries({ queryKey: ['unreadCount', user.id] });
  }, [threadId, user?.id]);

  // Real-time: listen for new messages in this thread
  useEffect(() => {
    if (!threadId) return;
    const channel = supabase
      .channel(`chat-${threadId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'chat_messages',
        filter: `thread_id=eq.${threadId}`,
      }, () => refetch())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [threadId]);

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setText('');
    try {
      await sendMessage.mutateAsync(trimmed);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (e) {
      setText(trimmed);
    }
  };

  // Determine chat partner name from first message from the other person
  const otherMessage = messages.find((m: any) => m.sender_id !== user?.id);
  const chatPartnerName = otherMessage?.sender?.full_name ?? 'Chat';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F9FAFB' }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        {/* Header */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          padding: 16,
          backgroundColor: '#FFFFFF',
          borderBottomWidth: 1,
          borderBottomColor: '#E5E7EB',
        }}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={{ marginRight: 12 }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Go back"
          >
            <ChevronLeft size={24} color="#1A56DB" />
          </TouchableOpacity>
          <Text style={{ fontSize: 18, fontWeight: '600', color: '#111827' }}>{chatPartnerName}</Text>
        </View>

        {/* Messages */}
        {isLoading ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator color="#1A56DB" />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item: any) => item.id}
            contentContainerStyle={{ padding: 16, gap: 8, flexGrow: 1 }}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
            renderItem={({ item }: { item: any }) => {
              const isMe = item.sender_id === user?.id;
              return (
                <View style={{ alignItems: isMe ? 'flex-end' : 'flex-start' }}>
                  {!isMe && (
                    <Text style={{ fontSize: 11, color: '#9CA3AF', marginBottom: 2, marginLeft: 4 }}>
                      {item.sender?.full_name} · Flat {item.sender?.flat_number}
                    </Text>
                  )}
                  <View style={{
                    maxWidth: '75%',
                    padding: 12,
                    borderRadius: 18,
                    backgroundColor: isMe ? '#1A56DB' : '#FFFFFF',
                    borderWidth: isMe ? 0 : 1,
                    borderColor: '#E5E7EB',
                    borderBottomRightRadius: isMe ? 4 : 18,
                    borderBottomLeftRadius: isMe ? 18 : 4,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.04,
                    shadowRadius: 2,
                    elevation: 1,
                  }}>
                    <Text style={{ color: isMe ? '#FFFFFF' : '#111827', fontSize: 15, lineHeight: 22 }}>
                      {item.body}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2, marginHorizontal: 4 }}>
                    {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
              );
            }}
            ListEmptyComponent={
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 80 }}>
                <Text style={{ color: '#9CA3AF', fontSize: 15 }}>No messages yet. Say hello!</Text>
              </View>
            }
          />
        )}

        {/* Input bar */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          padding: 12,
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E5E7EB',
          gap: 10,
        }}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Type a message..."
            placeholderTextColor="#9CA3AF"
            multiline
            style={{
              flex: 1,
              backgroundColor: '#F9FAFB',
              borderRadius: 20,
              paddingHorizontal: 16,
              paddingVertical: 10,
              fontSize: 15,
              maxHeight: 100,
              borderWidth: 1,
              borderColor: '#E5E7EB',
              color: '#111827',
            }}
          />
          <TouchableOpacity
            onPress={handleSend}
            disabled={!text.trim() || sendMessage.isPending}
            accessibilityLabel="Send message"
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: '#1A56DB',
              justifyContent: 'center',
              alignItems: 'center',
              opacity: !text.trim() ? 0.4 : 1,
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '700' }}>↑</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
