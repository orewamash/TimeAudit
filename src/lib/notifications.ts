"use client";

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: "info" | "success" | "warning" | "error";
  read: boolean;
  time: string;
}

export function pushNotification(title: string, message: string, type: AppNotification["type"] = "info") {
  if (typeof window === "undefined") return;
  
  const existingStr = localStorage.getItem("timeaudit_notifications");
  const notifications: AppNotification[] = existingStr ? JSON.parse(existingStr) : [];
  
  notifications.push({
    id: Math.random().toString(36).substring(2, 9),
    title,
    message,
    type,
    read: false,
    time: new Date().toISOString()
  });
  
  // Keep only the last 50
  if (notifications.length > 50) notifications.shift();
  
  localStorage.setItem("timeaudit_notifications", JSON.stringify(notifications));
  window.dispatchEvent(new Event("timeaudit_notify"));
}

export function markAllNotificationsRead() {
  if (typeof window === "undefined") return;
  const existingStr = localStorage.getItem("timeaudit_notifications");
  if (!existingStr) return;
  
  const notifications: AppNotification[] = JSON.parse(existingStr);
  notifications.forEach(n => n.read = true);
  localStorage.setItem("timeaudit_notifications", JSON.stringify(notifications));
  window.dispatchEvent(new Event("timeaudit_notify"));
}

export function getNotifications(): AppNotification[] {
  if (typeof window === "undefined") return [];
  const existingStr = localStorage.getItem("timeaudit_notifications");
  return existingStr ? JSON.parse(existingStr) : [];
}
