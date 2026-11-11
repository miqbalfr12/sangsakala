import { type InferInsertModel, type InferSelectModel } from "drizzle-orm";
import * as schema from "./schema";

// 1. Events
export type Event = InferSelectModel<typeof schema.events>;
export type NewEvent = InferInsertModel<typeof schema.events>;

// 2. Event Categories
export type EventCategory = InferSelectModel<typeof schema.eventCategories>;
export type NewEventCategory = InferInsertModel<typeof schema.eventCategories>;

// 3. Participants
export type Participant = InferSelectModel<typeof schema.participants>;
export type NewParticipant = InferInsertModel<typeof schema.participants>;

// 4. Participant Categories
export type ParticipantCategory = InferSelectModel<typeof schema.participantCategories>;
export type NewParticipantCategory = InferInsertModel<typeof schema.participantCategories>;

// 5. Panitia Users
export type PanitiaUser = InferSelectModel<typeof schema.panitiaUsers>;
export type NewPanitiaUser = InferInsertModel<typeof schema.panitiaUsers>;

// 6. Score Queue
export type ScoreQueueItem = InferSelectModel<typeof schema.scoreQueue>;
export type NewScoreQueueItem = InferInsertModel<typeof schema.scoreQueue>;

// 7. Score Records
export type ScoreRecord = InferSelectModel<typeof schema.scoreRecords>;
export type NewScoreRecord = InferInsertModel<typeof schema.scoreRecords>;

// 8. Rankings
export type Ranking = InferSelectModel<typeof schema.rankings>;
export type NewRanking = InferInsertModel<typeof schema.rankings>;

// 9. Aduan Matches
export type AduanMatch = InferSelectModel<typeof schema.aduanMatches>;
export type NewAduanMatch = InferInsertModel<typeof schema.aduanMatches>;

// 10. Generated Documents
export type GeneratedDocument = InferSelectModel<typeof schema.generatedDocuments>;
export type NewGeneratedDocument = InferInsertModel<typeof schema.generatedDocuments>;

// 11. Legacy GAS Sync Log (Archive)
export type GasSyncLog = InferSelectModel<typeof schema.gasSyncLog>;
export type NewGasSyncLog = InferInsertModel<typeof schema.gasSyncLog>;

// 12. Activity Logs
export type ActivityLog = InferSelectModel<typeof schema.activityLogs>;
export type NewActivityLog = InferInsertModel<typeof schema.activityLogs>;

// 13. App Settings
export type AppSetting = InferSelectModel<typeof schema.appSettings>;
export type NewAppSetting = InferInsertModel<typeof schema.appSettings>;

// 14. KTA Members
export type KtaMember = InferSelectModel<typeof schema.ktaMembers>;
export type NewKtaMember = InferInsertModel<typeof schema.ktaMembers>;

// 15. Payment Transactions
export type PaymentTransaction = InferSelectModel<typeof schema.paymentTransactions>;
export type NewPaymentTransaction = InferInsertModel<typeof schema.paymentTransactions>;

// 16. FESPATI Clubs
export type FespatiClub = InferSelectModel<typeof schema.fespatiClubs>;
export type NewFespatiClub = InferInsertModel<typeof schema.fespatiClubs>;

// 17-19. Mail Subsystem
export type MailDomain = InferSelectModel<typeof schema.mailDomains>;
export type NewMailDomain = InferInsertModel<typeof schema.mailDomains>;
export type MailUser = InferSelectModel<typeof schema.mailUsers>;
export type NewMailUser = InferInsertModel<typeof schema.mailUsers>;
export type MailAlias = InferSelectModel<typeof schema.mailAliases>;
export type NewMailAlias = InferInsertModel<typeof schema.mailAliases>;

// 20-31. Finance Subsystem
export type FinOrganization = InferSelectModel<typeof schema.finOrganizations>;
export type NewFinOrganization = InferInsertModel<typeof schema.finOrganizations>;
export type FinEventOrganization = InferSelectModel<typeof schema.finEventOrganizations>;
export type NewFinEventOrganization = InferInsertModel<typeof schema.finEventOrganizations>;
export type FinUser = InferSelectModel<typeof schema.finUsers>;
export type NewFinUser = InferInsertModel<typeof schema.finUsers>;
export type FinUserRole = InferSelectModel<typeof schema.finUserRoles>;
export type NewFinUserRole = InferInsertModel<typeof schema.finUserRoles>;
export type FinAccount = InferSelectModel<typeof schema.finAccounts>;
export type NewFinAccount = InferInsertModel<typeof schema.finAccounts>;
export type FinBudget = InferSelectModel<typeof schema.finBudgets>;
export type NewFinBudget = InferInsertModel<typeof schema.finBudgets>;
export type FinTransaction = InferSelectModel<typeof schema.finTransactions>;
export type NewFinTransaction = InferInsertModel<typeof schema.finTransactions>;
export type FinExpenseRequest = InferSelectModel<typeof schema.finExpenseRequests>;
export type NewFinExpenseRequest = InferInsertModel<typeof schema.finExpenseRequests>;
export type FinFeeSubmission = InferSelectModel<typeof schema.finFeeSubmissions>;
export type NewFinFeeSubmission = InferInsertModel<typeof schema.finFeeSubmissions>;
export type FinJournal = InferSelectModel<typeof schema.finJournals>;
export type NewFinJournal = InferInsertModel<typeof schema.finJournals>;
export type FinBankReconciliation = InferSelectModel<typeof schema.finBankReconciliations>;
export type NewFinBankReconciliation = InferInsertModel<typeof schema.finBankReconciliations>;
export type FinAuditLog = InferSelectModel<typeof schema.finAuditLogs>;
export type NewFinAuditLog = InferInsertModel<typeof schema.finAuditLogs>;
