import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import LogoPreloader from '@/components/LogoPreloader';
import { Text, Avatar, Badge, useTheme, List, Divider } from 'react-native-paper';
import { router } from 'expo-router';
import Toast from 'react-native-toast-message';
import { useGetConversations, useDeleteConversation } from '@/api/chat';
import { useAuthStore } from '@/store/authStore';

interface Chat {
  id: number;
  name: string;
  avatar: string;
  lastMessage: string;
  time: string;
  unreadCount: number;
}

const formatMessageTime = (timeStr: string | null | undefined): string => {
  if (!timeStr) return '';
  try {
    const dateVal = new Date(timeStr);
    return dateVal.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
};

export default function MessagesScreen() {
  const theme = useTheme();
  const currentUser = useAuthStore((state) => state.user);
  const { data: conversations, isLoading, refetch } = useGetConversations();
  const deleteConversationMutation = useDeleteConversation();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleDeleteConversation = (id: number, name: string) => {
    Alert.alert(
      'Delete Conversation',
      `Are you sure you want to delete your conversation with ${name}? This will delete the message history for you.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteConversationMutation.mutateAsync(id);
              Toast.show({
                type: 'success',
                text1: 'Chat Deleted',
                text2: `Successfully deleted conversation with ${name}.`,
              });
            } catch (err: any) {
              Toast.show({
                type: 'error',
                text1: 'Deletion Failed',
                text2: err?.message || 'Could not delete the conversation.',
              });
            }
          },
        },
      ],
    );
  };

  const chats: Chat[] = (conversations || []).map((c: any) => {
    // Find the other participant in the conversation
    const otherParticipant = c.participants?.find(
      (p: any) => Number(p.id) !== Number(currentUser?.id),
    ) ||
      c.participants?.[0] || { full_name: 'Chat Session', profile_image: '' };

    return {
      id: c.id,
      name: otherParticipant.full_name,
      avatar:
        otherParticipant.profile_image ||
        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=150',
      lastMessage: c.last_message || 'No messages yet',
      time: formatMessageTime(c.last_message_time),
      unreadCount: 0,
    };
  });

  if (isLoading && !refreshing) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.colors.background }]}>
        <LogoPreloader size={60} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <FlatList
        data={chats}
        keyExtractor={(item) => item.id.toString()}
        ItemSeparatorComponent={() => <Divider />}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text variant="titleMedium" style={{ color: theme.colors.outline }}>
              No messages yet
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <List.Item
            title={item.name}
            titleStyle={{ fontWeight: 'bold' }}
            description={item.lastMessage}
            descriptionNumberOfLines={2}
            onPress={() => router.push(`/chat/${item.id}`)}
            onLongPress={() => handleDeleteConversation(item.id, item.name)}
            left={(props) => (
              <View style={styles.avatarWrapper}>
                <Avatar.Image size={48} source={{ uri: item.avatar }} />
              </View>
            )}
            right={() => (
              <View style={styles.rightColumn}>
                <Text variant="bodySmall" style={{ color: theme.colors.outline }}>
                  {item.time}
                </Text>
                {item.unreadCount > 0 && (
                  <Badge style={{ backgroundColor: theme.colors.primary, marginTop: 4 }}>
                    {item.unreadCount}
                  </Badge>
                )}
              </View>
            )}
            style={styles.listItem}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarWrapper: {
    justifyContent: 'center',
    marginRight: 8,
  },
  rightColumn: {
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  listItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 64,
  },
});
