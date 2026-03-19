import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  KeyboardAvoidingView, Platform, SafeAreaView, ActivityIndicator, StyleSheet,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useChatMessages, useSendMessage } from '@/hooks/resident/useCommunity';
import { useAuthStore } from '@/store/authStore';
import { useReadStore } from '@/store/readStore';
import { supabase } from '@/services/supabase';
import { ChevronLeft, Send } from 'lucide-react-native';
import { useQueryClient } from '@tanstack/react-query';

const ACCENT = '#059669';

export default function CommitteeChatScreen() {
  const { threadId } = useLocalSearchParams<{ threadId: string }>();
  const user = useAuthStore((s) => s.user);
  const router = useRouter();
  const queryClient = useQueryClient();
  const markThreadRead = useReadStore((state) => state.markThreadRead);
  const { data: messages = [], isLoading, refetch } = useChatMessages(threadId ?? '');
  const sendMessage = useSendMessage(threadId ?? '');
  const [text, setText] = useState('');
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (!threadId || !user?.id) return;
    markThreadRead(threadId as string);
    queryClient.invalidateQueries({ queryKey: ['unreadCount', user.id] });
  }, [threadId, user?.id]);

  useEffect(() => {
    if (!threadId) return;
    const channel = supabase
      .channel(`chat-committee-${threadId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `thread_id=eq.${threadId}` }, () => refetch())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [threadId]);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: false }), 100);
    }
  }, [messages.length]);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setText('');
    sendMessage.mutate(trimmed);
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const formatTime = (ts: string) => {
    try {
      return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch { return ''; }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loadingContainer}><ActivityIndicator color={ACCENT} /></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <ChevronLeft size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Chat</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item: any) => item.id}
          contentContainerStyle={styles.messageList}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
          renderItem={({ item }: any) => {
            const isMe = String(item.sender_id) === String(user?.id);
            return (
              <View style={[styles.bubble, isMe ? styles.myBubble : styles.theirBubble]}>
                {!isMe && <Text style={styles.senderName}>{item.sender?.full_name ?? 'Unknown'}</Text>}
                <Text style={[styles.bubbleText, isMe && { color: '#FFFFFF' }]}>{item.body ?? ''}</Text>
                <Text style={[styles.bubbleTime, isMe && { color: 'rgba(255,255,255,0.7)' }]}>{formatTime(item.created_at)}</Text>
              </View>
            );
          }}
          ListEmptyComponent={<View style={styles.emptyChat}><Text style={styles.emptyChatText}>No messages yet. Say hi!</Text></View>}
        />

        <View style={styles.inputRow}>
          <TextInput
            style={styles.textInput}
            value={text}
            onChangeText={setText}
            placeholder="Type a message..."
            placeholderTextColor="#9CA3AF"
            multiline
            maxLength={500}
            keyboardShouldPersistTaps="handled"
          />
          <TouchableOpacity
            style={[styles.sendBtn, { backgroundColor: text.trim() ? ACCENT : '#E5E7EB' }]}
            onPress={handleSend}
            disabled={!text.trim() || sendMessage.isPending}
          >
            <Send size={20} color={text.trim() ? '#FFFFFF' : '#9CA3AF'} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#111827' },
  messageList: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  bubble: { maxWidth: '80%', borderRadius: 16, padding: 12, marginBottom: 8 },
  myBubble: { backgroundColor: '#059669', alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  theirBubble: { backgroundColor: '#F3F4F6', alignSelf: 'flex-start', borderBottomLeftRadius: 4 },
  senderName: { fontSize: 11, fontWeight: '600', color: '#059669', marginBottom: 2 },
  bubbleText: { fontSize: 15, color: '#111827', lineHeight: 21 },
  bubbleTime: { fontSize: 10, color: '#9CA3AF', marginTop: 4, alignSelf: 'flex-end' },
  emptyChat: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  emptyChatText: { fontSize: 15, color: '#9CA3AF' },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#E5E7EB', gap: 10 },
  textInput: { flex: 1, backgroundColor: '#F9FAFB', borderRadius: 20, borderWidth: 1, borderColor: '#E5E7EB', paddingHorizontal: 16, paddingVertical: 10, fontSize: 15, color: '#111827', maxHeight: 100 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
