import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  TextInput,
  Alert,
  BackHandler,
} from 'react-native';
import { Text, Avatar, IconButton, useTheme, ActivityIndicator, Surface } from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { useQueryClient } from '@tanstack/react-query';
import { io } from 'socket.io-client';
import LogoPreloader from '@/components/LogoPreloader';

import {
  useGetChatMessages,
  useSendChatMessage,
  useGetConversation,
  useDeleteConversation,
} from '@/api/chat';
import { useAuthStore } from '@/store/authStore';

interface Message {
  id: string;
  sender: 'me' | 'them';
  text: string;
  time: string;
  read: boolean;
  image?: string;
}

const formatMessageTime = (createdAt: string | null | undefined): string => {
  const dateVal = createdAt ? new Date(createdAt) : new Date();
  return dateVal.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function ChatScreen() {
  const { id } = useLocalSearchParams();
  const theme = useTheme();
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const backAction = () => {
      router.replace('/(tabs)/messages');
      return true;
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction
    );

    return () => backHandler.remove();
  }, []);

  useEffect(() => {
    // Dynamically resolve Socket server URL from API URL
    const apiUrl = process.env.EXPO_PUBLIC_API_URL || '';
    const socketUrl = apiUrl.replace('/wp-json/rentabuja/v1', '');
    
    console.log('Connecting to real-time chat socket at:', socketUrl);
    const socket = io(socketUrl, {
      transports: ['websocket'],
      autoConnect: true,
    });

    socket.on('connect', () => {
      console.log('Chat socket connected');
      socket.emit('join_conversation', { conversation_id: Number(id), user_id: user?.id });
    });

    socket.on('new_message', () => {
      // Invalidate queries to fetch the fresh chat messages from the server instantly
      queryClient.invalidateQueries({ queryKey: ['chat-messages', Number(id)] });
      queryClient.invalidateQueries({ queryKey: ['chat-conversations'] });
    });

    socket.on('connect_error', (error) => {
      console.log('Socket connection error (falling back to 1s HTTP polling):', error.message);
    });

    return () => {
      socket.disconnect();
    };
  }, [id, user, queryClient]);

  // Fetch conversation details from backend
  const { data: conversation, isLoading: isChatLoading } = useGetConversation(Number(id));

  // Find the other participant in the conversation
  const otherParticipant = conversation?.participants?.find(
    (p: any) => Number(p.id) !== Number(user?.id),
  ) ||
    conversation?.participants?.[0] || {
      full_name: 'Chat Session',
      profile_image: '',
      email: 'Participant',
    };

  const chatInfo = {
    name: otherParticipant.full_name,
    avatar:
      otherParticipant.profile_image ||
      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=150',
    title: otherParticipant.email || 'Chat Participant',
  };

  const [inputText, setInputText] = useState('');
  const flatListRef = useRef<FlatList>(null);

  // TanStack queries for dynamic chat records
  const { data: serverMessages } = useGetChatMessages(Number(id));
  const sendMessageMutation = useSendChatMessage();
  const deleteConversationMutation = useDeleteConversation();
  const isTyping = false; // Disable fake typing indicator mapped incorrectly to our own sendMessage pending state

  const messageData = Array.isArray(serverMessages)
    ? serverMessages
    : (serverMessages as any)?.messages || [];

  // Map server database records to screen UI messages (reversed for inverted FlatList)
  const messages: Message[] = messageData
    .map((msg: any) => {
      const msgSenderId = msg.sender_id !== undefined ? msg.sender_id : (msg.created_by !== undefined ? msg.created_by : msg.user_id);
      const isMe = Number(msgSenderId) === Number(user?.id);
      
      // Log sample messages for diagnostic visibility
      console.log(`[Chat Debug] Msg ID: ${msg.id} | Sender ID: ${msgSenderId} | Logged-in User ID: ${user?.id} | isMe: ${isMe}`);
      
      return {
        id: String(msg.id),
        sender: isMe ? 'me' : 'them',
        text: msg.message,
        time: formatMessageTime(msg.created_at),
        read: true,
      };
    })
    .reverse();

  const handleDeleteChat = () => {
    Alert.alert(
      'Delete Chat',
      'Are you sure you want to delete this conversation? This will clear the chat history for you.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteConversationMutation.mutateAsync(Number(id));
              Toast.show({
                type: 'success',
                text1: 'Chat Deleted',
                text2: 'Successfully deleted conversation.',
              });
              router.replace('/(tabs)/messages');
            } catch (err: any) {
              Toast.show({
                type: 'error',
                text1: 'Error',
                text2: err?.message || 'Could not delete conversation.',
              });
            }
          },
        },
      ],
    );
  };

  const handleSend = async (textToSend = inputText) => {
    if (!textToSend.trim()) return;

    try {
      await sendMessageMutation.mutateAsync({
        conversationId: Number(id),
        message: textToSend,
      });
      setInputText('');
      setTimeout(() => flatListRef.current?.scrollToOffset({ offset: 0, animated: true }), 100);
    } catch {
      Toast.show({
        type: 'error',
        text1: 'Message Failed',
        text2: 'Unable to deliver message over database sockets.',
      });
    }
  };

  if (isChatLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.colors.background }]}>
        <LogoPreloader size={60} />
      </View>
    );
  }

  if (!chatInfo) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.colors.background }]}>
        <Text>Chat session not found</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {/* Header bar with Status Indicator */}
      <Surface
        style={[styles.header, { backgroundColor: theme.colors.elevation.level2 }]}
        elevation={2}
      >
        <IconButton
          icon="chevron-left"
          iconColor={theme.colors.primary}
          size={24}
          onPress={() => {
            router.replace('/(tabs)/messages');
          }}
        />
        <Avatar.Image size={40} source={{ uri: chatInfo.avatar }} style={styles.headerAvatar} />
        <View style={styles.headerTitle}>
          <Text variant="titleMedium" style={{ fontWeight: 'bold' }}>
            {chatInfo.name}
          </Text>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: '#00D084' }]} />
            <Text variant="bodySmall" style={{ color: theme.colors.outline, marginLeft: 4 }}>
              Active Now • {chatInfo.title}
            </Text>
          </View>
        </View>
        <IconButton
          icon="delete-outline"
          iconColor={theme.colors.error}
          onPress={handleDeleteChat}
        />
        <IconButton
          icon="phone-outline"
          iconColor={theme.colors.primary}
          onPress={() =>
            Toast.show({
              type: 'info',
              text1: 'Calling...',
              text2: `Connecting cellular line to ${chatInfo.name}`,
            })
          }
        />
      </Surface>

      {/* Message List */}
      <FlatList
        ref={flatListRef}
        data={messages}
        inverted
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messageList}
        renderItem={({ item }) => {
          const isMe = item.sender === 'me';
          return (
            <View style={[styles.messageRow, isMe ? styles.myRow : styles.theirRow]}>
              {!isMe && (
                <Avatar.Image
                  size={32}
                  source={{ uri: chatInfo.avatar }}
                  style={styles.chatAvatar}
                />
              )}
              <View
                style={[
                  styles.bubble,
                  isMe
                    ? [styles.myBubble, { backgroundColor: theme.colors.primary }]
                    : [styles.theirBubble, { backgroundColor: theme.colors.elevation.level3 }],
                ]}
              >
                {item.image && <Image source={{ uri: item.image }} style={styles.bubbleImage} />}
                <Text
                  style={[styles.messageText, { color: isMe ? '#ffffff' : theme.colors.onSurface }]}
                >
                  {item.text}
                </Text>
                <View style={styles.bubbleFooter}>
                  <Text
                    style={[
                      styles.timeText,
                      { color: isMe ? 'rgba(255,255,255,0.7)' : theme.colors.outline },
                    ]}
                  >
                    {item.time}
                  </Text>
                  {isMe && (
                    <IconButton
                      icon={item.read ? 'check-all' : 'check'}
                      size={12}
                      iconColor={item.read ? '#00D084' : 'rgba(255,255,255,0.7)'}
                      style={styles.receiptIcon}
                    />
                  )}
                </View>
              </View>
            </View>
          );
        }}
        ListHeaderComponent={
          isTyping ? (
            <View style={styles.typingContainer}>
              <Avatar.Image size={32} source={{ uri: chatInfo.avatar }} style={styles.chatAvatar} />
              <View
                style={[
                  styles.bubble,
                  styles.theirBubble,
                  {
                    backgroundColor: theme.colors.elevation.level3,
                    paddingVertical: 8,
                    paddingHorizontal: 12,
                  },
                ]}
              >
                <View style={styles.typingIndicator}>
                  <ActivityIndicator size="small" color={theme.colors.primary} />
                  <Text variant="bodySmall" style={{ color: theme.colors.outline, marginLeft: 8 }}>
                    {chatInfo.name.split(' ')[0]} is typing...
                  </Text>
                </View>
              </View>
            </View>
          ) : null
        }
      />

      {/* Input panel at bottom */}
      <Surface
        style={[
          styles.inputPanel,
          {
            backgroundColor: theme.colors.elevation.level2,
            paddingBottom: insets.bottom > 0 ? insets.bottom : 8,
          },
        ]}
        elevation={3}
      >
        <TextInput
          placeholder="Type your message..."
          placeholderTextColor={theme.colors.outline}
          value={inputText}
          onChangeText={setInputText}
          style={[
            styles.textInput,
            {
              color: theme.colors.onSurface,
              backgroundColor: theme.colors.elevation.level1,
              borderColor: theme.colors.outlineVariant,
            },
          ]}
          onSubmitEditing={() => handleSend()}
        />
        <IconButton
          icon="send"
          iconColor={inputText.trim() ? theme.colors.primary : theme.colors.outline}
          disabled={!inputText.trim()}
          onPress={() => handleSend()}
        />
      </Surface>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 48,
    paddingBottom: 8,
    paddingHorizontal: 8,
  },
  headerAvatar: {
    marginLeft: 4,
  },
  headerTitle: {
    flex: 1,
    marginLeft: 12,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  messageList: {
    padding: 16,
    paddingBottom: 24,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 16,
    maxWidth: '80%',
  },
  myRow: {
    alignSelf: 'flex-end',
  },
  theirRow: {
    alignSelf: 'flex-start',
  },
  chatAvatar: {
    marginRight: 8,
    alignSelf: 'flex-end',
  },
  bubble: {
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 14,
    elevation: 1,
  },
  myBubble: {
    borderBottomRightRadius: 4,
  },
  theirBubble: {
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },
  bubbleImage: {
    width: 200,
    height: 130,
    borderRadius: 10,
    marginBottom: 8,
  },
  bubbleFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  timeText: {
    fontSize: 10,
  },
  receiptIcon: {
    margin: 0,
    padding: 0,
    marginLeft: 4,
    height: 12,
    width: 12,
  },
  typingContainer: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputPanel: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(128,128,128,0.1)',
  },
  textInput: {
    flex: 1,
    height: 40,
    fontSize: 15,
    borderRadius: 20,
    paddingHorizontal: 16,
    borderWidth: 1,
    marginHorizontal: 8,
  },
});
