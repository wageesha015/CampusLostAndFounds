import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import {
  addItem,
  deleteItem,
  ItemStatus,
  LostFoundItem,
  subscribeToItems,
  toggleItemStatus,
  updateItem,
} from "../services/itemService";

type FilterOption = "All" | ItemStatus;

export default function HomeScreen() {
 
  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filter, setFilter] = useState<FilterOption>("All");

  
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState<string>("");
  const [location, setLocation] = useState<string>("");
  const [contact, setContact] = useState<string>("");
  const [status, setStatus] = useState<ItemStatus>("Lost");
  const [submitting, setSubmitting] = useState<boolean>(false);

 
  useEffect(() => {
    const unsubscribe = subscribeToItems(
      (data) => {
        setItems(data);
        setLoading(false);
      },
      (error) => {
        console.error("Firestore Listener Error:", error);
        Alert.alert("Connection Error", "Could not sync with Firebase.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  
  const filteredItems = useMemo(() => {
    if (filter === "All") return items;
    return items.filter((item) => item.status === filter);
  }, [items, filter]);

  const lostCount = items.filter((i) => i.status === "Lost").length;
  const foundCount = items.filter((i) => i.status === "Found").length;

  const openCreateModal = () => {
    setEditingId(null);
    setTitle("");
    setLocation("");
    setContact("");
    setStatus("Lost");
    setModalVisible(true);
  };

  const openEditModal = (item: LostFoundItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setLocation(item.location);
    setContact(item.contact);
    setStatus(item.status);
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!title.trim() || !location.trim() || !contact.trim()) {
      Alert.alert("Missing Fields", "Please fill in all fields before saving.");
      return;
    }

    try {
      setSubmitting(true);
      if (editingId) {
        await updateItem(editingId, { title, location, contact, status });
      } else {
        await addItem({ title, location, contact, status });
      }
      setModalVisible(false);
    } catch (error) {
      console.error("Save Error:", error);
      Alert.alert("Error", "Failed to save item to Firebase.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (item: LostFoundItem) => {
    try {
      await toggleItemStatus(item.id, item.status);
    } catch (error) {
      console.error("Toggle Error:", error);
      Alert.alert("Error", "Could not update status.");
    }
  };

  const handleDelete = (item: LostFoundItem) => {
    Alert.alert(
      "Delete Notice",
      `Are you sure you want to delete "${item.title}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteItem(item.id);
            } catch (error) {
              console.error("Delete Error:", error);
              Alert.alert("Error", "Could not delete item.");
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: LostFoundItem }) => {
    const isLost = item.status === "Lost";

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <View
            style={[
              styles.badge,
              isLost ? styles.badgeLost : styles.badgeFound,
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                isLost ? styles.badgeTextLost : styles.badgeTextFound,
              ]}
            >
              {item.status}
            </Text>
          </View>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="location-outline" size={16} color="#64748B" />
          <Text style={styles.detailText}>{item.location}</Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="call-outline" size={16} color="#64748B" />
          <Text style={styles.detailText}>{item.contact}</Text>
        </View>

        <View style={styles.cardDivider} />

        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.toggleButton}
            onPress={() => handleToggleStatus(item)}
          >
            <Ionicons
              name={isLost ? "checkmark-circle-outline" : "help-circle-outline"}
              size={18}
              color="#2563EB"
            />
            <Text style={styles.toggleButtonText}>
              {isLost ? "Mark as Found" : "Mark as Lost"}
            </Text>
          </TouchableOpacity>

          <View style={styles.iconActions}>
            <TouchableOpacity
              style={styles.iconButton}
              onPress={() => openEditModal(item)}
            >
              <Ionicons name="create-outline" size={20} color="#475569" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.iconButton, styles.deleteIconButton]}
              onPress={() => handleDelete(item)}
            >
              <Ionicons name="trash-outline" size={20} color="#DC2626" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Fixed Top Section: Header, Stats, Filter Tabs */}
      <View style={styles.fixedTopSection}>
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Campus Lost & Found</Text>
            <Text style={styles.headerSubtitle}>
              Live Cloud Sync via Firebase
            </Text>
          </View>
          <TouchableOpacity style={styles.postButton} onPress={openCreateModal}>
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.postButtonText}>Post</Text>
          </TouchableOpacity>
        </View>

        {/* Summary Stats */}
        <View style={styles.statsContainer}>
          <View style={[styles.statCard, styles.lostStatCard]}>
            <Text style={[styles.statNumber, { color: "#DC2626" }]}>
              {lostCount}
            </Text>
            <Text style={styles.statLabel}>Lost Items</Text>
          </View>
          <View style={[styles.statCard, styles.foundStatCard]}>
            <Text style={[styles.statNumber, { color: "#16A34A" }]}>
              {foundCount}
            </Text>
            <Text style={styles.statLabel}>Found Items</Text>
          </View>
        </View>

        {/* Filter Tabs */}
        <View style={styles.filterContainer}>
          {(["All", "Lost", "Found"] as FilterOption[]).map((tab) => {
            const active = filter === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setFilter(tab)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    active && styles.filterChipTextActive,
                  ]}
                >
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Scrollable Feed */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.emptySubtext}>Syncing with Firebase...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons
                name="cloud-done-outline"
                size={56}
                color="#94A3B8"
              />
              <Text style={styles.emptyTitle}>No items posted yet</Text>
              <Text style={styles.emptySubtext}>
                Tap "+ Post" to add the first notice to Firebase.
              </Text>
            </View>
          }
        />
      )}

      
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId ? "Edit Notice" : "Post New Notice"}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Status</Text>
            <View style={styles.statusToggleRow}>
              <TouchableOpacity
                style={[
                  styles.statusOption,
                  status === "Lost" && styles.statusOptionLostActive,
                ]}
                onPress={() => setStatus("Lost")}
              >
                <Text
                  style={[
                    styles.statusOptionText,
                    status === "Lost" && styles.statusOptionTextActive,
                  ]}
                >
                  Lost
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.statusOption,
                  status === "Found" && styles.statusOptionFoundActive,
                ]}
                onPress={() => setStatus("Found")}
              >
                <Text
                  style={[
                    styles.statusOptionText,
                    status === "Found" && styles.statusOptionTextActive,
                  ]}
                >
                  Found
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Item Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Blue Casio Calculator"
              placeholderTextColor="#94A3B8"
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.inputLabel}>Location</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Main Library 2nd Floor"
              placeholderTextColor="#94A3B8"
              value={location}
              onChangeText={setLocation}
            />

            <Text style={styles.inputLabel}>Contact Number</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 077-1234567"
              placeholderTextColor="#94A3B8"
              keyboardType="phone-pad"
              value={contact}
              onChangeText={setContact}
            />

            <TouchableOpacity
              style={[
                styles.submitButton,
                submitting && styles.submitButtonDisabled,
              ]}
              onPress={handleSave}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitButtonText}>
                  {editingId ? "Update Notice" : "Publish to Cloud"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  fixedTopSection: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: "#F8FAFC",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#0F172A",
  },
  headerSubtitle: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 2,
  },
  postButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#2563EB",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 4,
  },
  postButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 15,
  },
  statsContainer: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  lostStatCard: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  foundStatCard: {
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "700",
  },
  statLabel: {
    fontSize: 13,
    color: "#475569",
    fontWeight: "500",
    marginTop: 4,
  },
  filterContainer: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 4,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#E2E8F0",
  },
  filterChipActive: {
    backgroundColor: "#0F172A",
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#475569",
  },
  filterChipTextActive: {
    color: "#FFFFFF",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
    flexGrow: 1,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
    gap: 8,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#0F172A",
    flex: 1,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeLost: {
    backgroundColor: "#FEE2E2",
  },
  badgeFound: {
    backgroundColor: "#DCFCE7",
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "700",
  },
  badgeTextLost: {
    color: "#DC2626",
  },
  badgeTextFound: {
    color: "#16A34A",
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  detailText: {
    fontSize: 14,
    color: "#475569",
  },
  cardDivider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 10,
  },
  cardActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  toggleButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  toggleButtonText: {
    color: "#2563EB",
    fontSize: 13,
    fontWeight: "600",
  },
  iconActions: {
    flexDirection: "row",
    gap: 8,
  },
  iconButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  deleteIconButton: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#334155",
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 4,
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0F172A",
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 6,
    marginTop: 12,
  },
  statusToggleRow: {
    flexDirection: "row",
    gap: 12,
  },
  statusOption: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  statusOptionLostActive: {
    backgroundColor: "#DC2626",
    borderColor: "#DC2626",
  },
  statusOptionFoundActive: {
    backgroundColor: "#16A34A",
    borderColor: "#16A34A",
  },
  statusOptionText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#475569",
  },
  statusOptionTextActive: {
    color: "#FFFFFF",
  },
  input: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#0F172A",
    backgroundColor: "#F8FAFC",
  },
  submitButton: {
    backgroundColor: "#2563EB",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 24,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
