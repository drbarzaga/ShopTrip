import { relations } from "drizzle-orm";
import {
  pgTable,
  text,
  timestamp,
  boolean,
  index,
  real,
  integer,
} from "drizzle-orm/pg-core";

// -------------------------------- Authentication Tables --------------------------------
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  preferredCurrency: text("preferred_currency").default("UYU").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    activeOrganizationId: text("active_organization_id"),
  },
  (table) => [index("session_userId_idx").on(table.userId)]
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("account_userId_idx").on(table.userId)]
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)]
);

// -------------------------------- Organization Tables --------------------------------

export const organization = pgTable("organization", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  logo: text("logo"),
  createdAt: timestamp("created_at").notNull(),
  metadata: text("metadata"),
});

export const member = pgTable(
  "member",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text("role").default("member").notNull(),
    createdAt: timestamp("created_at").notNull(),
  },
  (table) => [
    index("member_organizationId_idx").on(table.organizationId),
    index("member_userId_idx").on(table.userId),
  ]
);

export const invitation = pgTable(
  "invitation",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: text("role"),
    status: text("status").default("pending").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    inviterId: text("inviter_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [
    index("invitation_organizationId_idx").on(table.organizationId),
    index("invitation_email_idx").on(table.email),
  ]
);

// -------------------------------- End of Organization Tables --------------------------------

// -------------------------------- Trips Tables --------------------------------

export const trip = pgTable(
  "trip",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    destination: text("destination"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    organizationId: text("organization_id").references(() => organization.id, {
      onDelete: "cascade",
    }),
    startDate: timestamp("start_date"),
    endDate: timestamp("end_date"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("trip_userId_idx").on(table.userId),
    index("trip_slug_idx").on(table.slug),
    index("trip_organizationId_idx").on(table.organizationId),
  ]
);

export const tripItem = pgTable(
  "trip_item",
  {
    id: text("id").primaryKey(),
    tripId: text("trip_id")
      .notNull()
      .references(() => trip.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    price: real("price"),
    quantity: integer("quantity").default(1).notNull(),
    purchased: boolean("purchased").default(false).notNull(),
    purchasedAt: timestamp("purchased_at"),
    addedBy: text("added_by").references(() => user.id, {
      onDelete: "set null",
    }),
    purchasedBy: text("purchased_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("tripItem_tripId_idx").on(table.tripId),
    index("tripItem_purchased_idx").on(table.purchased),
    index("tripItem_addedBy_idx").on(table.addedBy),
    index("tripItem_purchasedBy_idx").on(table.purchasedBy),
  ]
);

export const tripChecklistItem = pgTable(
  "trip_checklist_item",
  {
    id: text("id").primaryKey(),
    tripId: text("trip_id")
      .notNull()
      .references(() => trip.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    completed: boolean("completed").default(false).notNull(),
    completedAt: timestamp("completed_at"),
    completedBy: text("completed_by").references(() => user.id, {
      onDelete: "set null",
    }),
    order: integer("order").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("tripChecklistItem_tripId_idx").on(table.tripId),
    index("tripChecklistItem_completed_idx").on(table.completed),
    index("tripChecklistItem_completedBy_idx").on(table.completedBy),
  ]
);

// -------------------------------- End of Trips Tables --------------------------------

// -------------------------------- FCM Tokens Table --------------------------------

export const fcmToken = pgTable(
  "fcm_tokens",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    deviceInfo: text("device_info"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("fcm_tokens_user_id_idx").on(table.userId),
    index("fcm_tokens_token_idx").on(table.token),
  ]
);

// -------------------------------- End of FCM Tokens Table --------------------------------

// -------------------------------- Notifications Table --------------------------------

export const notification = pgTable(
  "notification",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // trip_created, item_created, etc.
    title: text("title").notNull(),
    message: text("message").notNull(),
    tripId: text("trip_id").references(() => trip.id, {
      onDelete: "set null",
    }),
    itemId: text("item_id"),
    read: boolean("read").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("notification_userId_idx").on(table.userId),
    index("notification_read_idx").on(table.read),
    index("notification_createdAt_idx").on(table.createdAt),
  ]
);

// -------------------------------- End of Notifications Table --------------------------------

// -------------------------------- Notification Preferences Table --------------------------------

export const notificationPreferences = pgTable(
  "notification_preferences",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" })
      .unique(),
    tripCreated: boolean("trip_created").default(true).notNull(),
    tripUpdated: boolean("trip_updated").default(true).notNull(),
    tripDeleted: boolean("trip_deleted").default(true).notNull(),
    itemCreated: boolean("item_created").default(true).notNull(),
    itemUpdated: boolean("item_updated").default(true).notNull(),
    itemDeleted: boolean("item_deleted").default(true).notNull(),
    itemPurchased: boolean("item_purchased").default(true).notNull(),
    invitationReceived: boolean("invitation_received").default(true).notNull(),
    invitationAccepted: boolean("invitation_accepted").default(true).notNull(),
    reminderEnabled: boolean("reminder_enabled").default(false).notNull(),
    reminderDaysBefore: integer("reminder_days_before").default(1).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("notification_preferences_userId_idx").on(table.userId),
  ]
);

// -------------------------------- End of Notification Preferences Table --------------------------------

// -------------------------------- Reminders Table --------------------------------

export const reminder = pgTable(
  "reminder",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    tripId: text("trip_id")
      .notNull()
      .references(() => trip.id, { onDelete: "cascade" }),
    reminderDate: timestamp("reminder_date").notNull(),
    message: text("message"),
    sent: boolean("sent").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("reminder_userId_idx").on(table.userId),
    index("reminder_tripId_idx").on(table.tripId),
    index("reminder_reminderDate_idx").on(table.reminderDate),
    index("reminder_sent_idx").on(table.sent),
  ]
);

// -------------------------------- End of Reminders Table --------------------------------

// -------------------------------- Dashboard Trip Preferences Table (Deprecated) --------------------------------
// Esta tabla es antigua y no se usa en el código actual
// Se preserva temporalmente para evitar pérdida de datos
// TODO: Verificar si tiene datos importantes y migrarlos o eliminarla

export const dashboardTripPreferences = pgTable(
  "dashboard_trip_preferences",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // Campos genéricos para preservar cualquier estructura existente
    preferences: text("preferences"), // JSON string si es necesario
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (table) => [
    index("dashboard_trip_preferences_userId_idx").on(table.userId),
  ]
);

// -------------------------------- End of Dashboard Trip Preferences Table --------------------------------

// -------------------------------- Relations ---------------------------------------------------

export const userRelations = relations(user, ({ many, one }) => ({
  sessions: many(session),
  accounts: many(account),
  trips: many(trip),
  members: many(member),
  invitations: many(invitation),
  addedItems: many(tripItem, { relationName: "addedBy" }),
  purchasedItems: many(tripItem, { relationName: "purchasedBy" }),
  notificationPreferences: one(notificationPreferences),
  reminders: many(reminder),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

export const tripRelations = relations(trip, ({ one, many }) => ({
  user: one(user, {
    fields: [trip.userId],
    references: [user.id],
  }),
  organization: one(organization, {
    fields: [trip.organizationId],
    references: [organization.id],
  }),
  items: many(tripItem),
  checklistItems: many(tripChecklistItem),
  reminders: many(reminder),
}));

export const tripItemRelations = relations(tripItem, ({ one }) => ({
  trip: one(trip, {
    fields: [tripItem.tripId],
    references: [trip.id],
  }),
  addedByUser: one(user, {
    fields: [tripItem.addedBy],
    references: [user.id],
    relationName: "addedBy",
  }),
  purchasedByUser: one(user, {
    fields: [tripItem.purchasedBy],
    references: [user.id],
    relationName: "purchasedBy",
  }),
}));

export const tripChecklistItemRelations = relations(tripChecklistItem, ({ one }) => ({
  trip: one(trip, {
    fields: [tripChecklistItem.tripId],
    references: [trip.id],
  }),
  completedByUser: one(user, {
    fields: [tripChecklistItem.completedBy],
    references: [user.id],
    relationName: "completedBy",
  }),
}));

export const organizationRelations = relations(organization, ({ many }) => ({
  members: many(member),
  invitations: many(invitation),
  trips: many(trip),
}));

export const memberRelations = relations(member, ({ one }) => ({
  organization: one(organization, {
    fields: [member.organizationId],
    references: [organization.id],
  }),
  user: one(user, {
    fields: [member.userId],
    references: [user.id],
  }),
}));

export const invitationRelations = relations(invitation, ({ one }) => ({
  organization: one(organization, {
    fields: [invitation.organizationId],
    references: [organization.id],
  }),
  inviter: one(user, {
    fields: [invitation.inviterId],
    references: [user.id],
  }),
}));

// -------------------------------- End of Relations ------------------------------------------------

export const schema = {
  user,
  session,
  account,
  verification,
  organization,
  member,
  invitation,
  trip,
  tripItem,
  tripChecklistItem,
  dashboardTripPreferences,
  fcmToken,
};
