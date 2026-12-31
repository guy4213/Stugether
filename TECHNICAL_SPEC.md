# TECHNICAL SPEC — Stugether

**גרסה:** 1.0 · **תאריך:** 11.09.2026
**נגזר מ-** `SPEC.md`. במקרה של סתירה — `SPEC.md` גובר על המוצר, מסמך זה גובר על המימוש.

---

## 1. Stack

| רכיב                           | בחירה                                         | נימוק                                                                |
| ------------------------------ | --------------------------------------------- | -------------------------------------------------------------------- |
| Frontend                       | Next.js (App Router) + TypeScript             | SSR, Server Components, קרוב ל-Vercel                                |
| Styling                        | Tailwind + logical properties                 | RTL native ב-Tailwind 3.3+, בלי plugin                               |
| פונט                           | Heebo דרך `next/font`                         | עברית, self-hosted, בלי CLS                                          |
| UI                             | shadcn/ui + Radix                             | מהירות פיתוח. דורש RTL audit                                         |
| DB / Auth / Realtime / Storage | Supabase (Postgres)                           | RLS, Realtime ו-Auth בחבילה אחת                                      |
| **לוגיקת AI**                  | **Next.js Route Handlers (Node runtime)**     | ראה §1.1                                                             |
| AI                             | Gemini API, streaming                         | מפתח על שם הלקוח                                                     |
| Hosting                        | Vercel                                        |                                                                      |
| Errors                         | Sentry (free tier)                            | חובה ל-4 חודשי התחזוקה                                               |
| Cron                           | **אין**                                       | ראה §6.4                                                             |
| Email                          | SMTP של הלקוח דרך `nodemailer` (`lib/email/`) | מייל על הזמנה לחדר, אחרי התגובה (`after()`). בלי `SMTP_HOST` — no-op |

### 1.1 למה Route Handlers ולא Supabase Edge Functions

ההצעה המקורית כללה Edge Functions. **Trade-off:**

|             | Route Handlers (נבחר)     | Edge Functions            |
| ----------- | ------------------------- | ------------------------- |
| Codebase    | אחד                       | שניים, שתי סביבות runtime |
| לוגים       | Vercel + Sentry, מקום אחד | פיצול בין שני dashboards  |
| סודות       | Vercel env                | Supabase secrets          |
| מסירה ללקוח | deploy אחד להסביר         | שניים                     |

ההכרעה היא **maintainability** — 4 חודשי תחזוקה ומסירה ללקוח שווים יותר מהקרבה ל-DB. הסודות נשארים server-side בשני המקרים.

**מגבלה לוודא ב-M0:** `maxDuration` ב-Vercel Hobby מוגבל ל-60 שניות. מספיק ל-Gemini Flash, אבל צריך לאמת את תוכנית הלקוח.

---

## 2. ארכיטקטורה

```mermaid
flowchart TB
    subgraph Client["דפדפן"]
        UI["Next.js Client Components"]
        RT["useRoomChannel()"]
    end

    subgraph Vercel["Vercel"]
        RSC["Server Components"]
        API["Route Handler<br/>POST /api/rooms/[id]/messages"]
        AFTER["after() — runGemini"]
    end

    subgraph Supabase["Supabase"]
        AUTH["Auth"]
        PG[("Postgres + RLS")]
        REALTIME["Realtime"]
        STORAGE["Storage"]
    end

    GEMINI["Gemini API"]
    SENTRY["Sentry"]

    UI -->|"קריאה דרך repositories"| RSC
    UI -->|"כתיבה"| API
    RSC --> PG
    API -->|"INSERT + start_ai_run"| PG
    API -.->|"אחרי ה-response"| AFTER
    AFTER -->|"stream"| GEMINI
    AFTER -->|"UPDATE סופי"| PG
    PG --> REALTIME
    REALTIME -->|"postgres_changes + presence"| RT
    RT --> UI
    UI --> AUTH
    UI --> STORAGE
    API --> SENTRY
    AFTER --> SENTRY
```

### 2.1 זרימת הודעה עם AI

```mermaid
sequenceDiagram
    participant A as סטודנט א
    participant B as סטודנט ב
    participant API as Route Handler
    participant DB as Postgres
    participant RT as Realtime
    participant G as Gemini

    A->>API: POST messages "@AI מה זה rank של מטריצה?"
    API->>DB: INSERT messages (user)
    DB-->>RT: postgres_changes
    RT-->>B: ההודעה מופיעה
    API->>DB: RPC start_ai_run()
    Note over DB: טרנזקציה אחת — stale-check,<br/>rate limit, INSERT ai_runs (מנעול),<br/>INSERT placeholder
    DB-->>RT: postgres_changes
    RT-->>A: העוזר כותב…
    RT-->>B: העוזר כותב…
    API-->>A: 201 message + aiStatus started

    Note over API: after() — אחרי ה-response
    API->>DB: ai_runs.status = running
    API->>G: generateContentStream(context)
    G-->>API: chunks
    API->>DB: UPDATE message content, status=complete
    DB-->>RT: postgres_changes
    RT-->>A: התשובה
    RT-->>B: התשובה
```

### 2.2 גבולות קוד (נאכפים ב-ESLint)

שלושה גבולות שמאפשרים מעבר עתידי ל-self-hosted בעלות נמוכה (ראה `PHASE3.md`):

| גבול                      | כלל                                                          |
| ------------------------- | ------------------------------------------------------------ |
| `lib/repositories/`       | **אין `supabase.from()` בקומפוננטות.** כל גישה ל-DB דרך repo |
| `hooks/useRoomChannel.ts` | **אין `supabase.channel()` בקומפוננטות**                     |
| `lib/storage/`            | **אין `supabase.storage` בקומפוננטות**                       |

אכיפה: ESLint `no-restricted-imports` על ייבוא ה-Supabase client מתוך `components/` ומתוך `app/**/page.tsx`. בלי הכלל הזה הגבול נשחק תוך שבועיים.

---

## 3. מודל נתונים

```mermaid
erDiagram
    institutions ||--o{ departments : ""
    institutions ||--o{ courses : ""
    departments  ||--o{ courses : ""
    institutions ||--o{ profiles : ""
    profiles     ||--o{ enrollments : ""
    courses      ||--o{ enrollments : ""
    courses      ||--o{ rooms : ""
    rooms        ||--o{ room_members : ""
    rooms        ||--o{ room_invitations : ""
    rooms        ||--o{ messages : ""
    rooms        ||--o{ ai_runs : ""
    profiles     ||--o{ room_members : ""
    profiles     ||--o{ messages : "sender"
    ai_runs      ||--o| messages : "תשובת AI"
```

### 3.1 קטלוג אקדמי

```sql
institutions (
  id uuid PK, name text NOT NULL, city text,
  is_active boolean DEFAULT true, created_at timestamptz
)

departments (
  id uuid PK, institution_id uuid FK,
  name text NOT NULL, is_active boolean DEFAULT true,
  UNIQUE (institution_id, name)
)

courses (
  id uuid PK,
  institution_id uuid FK, department_id uuid FK,
  code text, name text NOT NULL,
  year_level smallint, semester text,
  credits numeric(4,1), description text, source_url text,   -- 20261010000001
  is_active boolean DEFAULT true,
  UNIQUE (institution_id, code) WHERE code IS NOT NULL
)
INDEX courses (institution_id, department_id) WHERE is_active

-- Syllabus (20260925000001 + 20261010000001): topic → subtopic, one level.
course_topics (
  id uuid PK, course_id uuid FK ON DELETE CASCADE,
  parent_id uuid FK course_topics NULL,        -- NULL = top-level topic
  position smallint, title text, description text,
  source text  -- manual | official_description | official_syllabus | equivalent_course | ai_draft
  status text  -- verified | draft (borrowed/generated)
  source_ref text, source_url text, is_active boolean,
  UNIQUE (course_id, position) WHERE parent_id IS NULL,
  UNIQUE (parent_id, position) WHERE parent_id IS NOT NULL
)
-- progress_percent counts top-level topics only.

room_topics (room_id FK, topic_id FK, PK (room_id, topic_id))
-- written only via RPC set_room_topics(room_id, topic_ids[]): active owner,
-- active room, topics of the room's course, ≤10; refreshes rooms.topic
-- (the text the AI prompt uses as {room_topic}).
```

הקטלוג והסילבוס נקלטים ע"י `scripts/catalog/*` ממקורות ציבוריים ומיוצרים כ-migration (`20261010000002_hit_catalog.sql`). פירוט המקורות וסדר העדיפות: `supabase/catalog/README.md`.

### 3.2 משתמשים

```sql
profiles (
  id uuid PK -> auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL, avatar_url text, bio text,
  institution_id uuid FK, department_id uuid FK, study_year smallint,
  role text NOT NULL DEFAULT 'student'
       CHECK (role IN ('student','super_admin')),
  is_active boolean DEFAULT true,
  last_seen_at timestamptz, created_at, updated_at,
  -- 20261013000003 / 20261027000001 (CR 13.10, 27.10.2026)
  track text, semester smallint, hobbies text[], city text,
  study_times text[]      -- morning | noon | evening | night
  learning_styles text[]  -- עד 3: summaries | exercises | group | explanations |
                          --        discussions | sample_exams | pairs | memorization
  onboarded_at timestamptz -- NULL = שאלון ההרשמה טרם הושלם (SPEC §4.1)
)

enrollments (
  id uuid PK,
  user_id   uuid FK -> profiles ON DELETE CASCADE,
  course_id uuid FK -> courses  ON DELETE CASCADE,
  status text DEFAULT 'active' CHECK (status IN ('active','archived')),
  created_at,
  UNIQUE (user_id, course_id)
)
INDEX enrollments (course_id) WHERE status = 'active'
```

`INDEX(course_id)` משרת את מסך "סטודנטים בקורס" ואת בחירת המוזמנים — שתי שאילתות חמות.
הפרופיל נוצר ב-trigger `on_auth_user_created` על `auth.users`.
שינוי `role` נחסם ב-trigger — לא ניתן להעלות את עצמך ל-admin דרך עדכון פרופיל.

### 3.3 חדרים

```sql
rooms (
  id uuid PK,
  course_id  uuid FK NOT NULL,
  created_by uuid FK NOT NULL,
  name text NOT NULL, topic text,
  status text NOT NULL DEFAULT 'active'
         CHECK (status IN ('active','closed')),  -- 'archived' הוסר (20261112000014)
  ai_enabled boolean DEFAULT true,
  last_message_at timestamptz,
  created_at, archived_at
)
INDEX rooms (course_id, status)
INDEX rooms (last_message_at DESC NULLS LAST)

room_members (
  room_id uuid FK -> rooms    ON DELETE CASCADE,
  user_id uuid FK -> profiles ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner','member')),
  joined_at    timestamptz DEFAULT now(),
  left_at      timestamptz,
  last_in_room_at timestamptz,          -- in-room presence (20261224000001)
  last_read_at timestamptz DEFAULT now(),
  PRIMARY KEY (room_id, user_id)
)
INDEX room_members (user_id) WHERE left_at IS NULL

room_invitations (
  id uuid PK,
  room_id         uuid FK -> rooms ON DELETE CASCADE,
  inviter_id      uuid FK NOT NULL,
  invitee_user_id uuid FK NOT NULL,
  status text NOT NULL DEFAULT 'pending'
         CHECK (status IN ('pending','accepted','declined','expired','revoked')),
  expires_at   timestamptz NOT NULL DEFAULT now() + interval '7 days',
  responded_at timestamptz, created_at,
  UNIQUE (room_id, invitee_user_id) WHERE status = 'pending'
)
INDEX room_invitations (invitee_user_id, status) WHERE status = 'pending'
```

**למה שתי טבלאות ולא אחת:** `room_members` הוא "מי בפנים", `room_invitations` הוא "מי הוזמן". מיזוג לטבלה אחת עם `status='invited'` היה מוסיף תנאי לכל policy על `room_members`, ומאלץ כל שאילתת חברים לזכור לסנן.

**אכיפת 2-4:** לא ניתן לספור שורות ב-`CHECK`. האכיפה ב-RPC — §6.3.

### 3.4 הודעות

```sql
messages (
  id uuid PK DEFAULT gen_random_uuid(),
  room_id     uuid FK -> rooms ON DELETE CASCADE NOT NULL,
  sender_id   uuid FK -> profiles,
  sender_type text NOT NULL CHECK (sender_type IN ('user','ai','system')),
  content     text NOT NULL DEFAULT '',
  status      text NOT NULL DEFAULT 'complete'
              CHECK (status IN ('complete','streaming','failed')),
  ai_run_id   uuid FK -> ai_runs,
  metadata    jsonb DEFAULT '{}',
  created_at  timestamptz DEFAULT now(),
  deleted_at  timestamptz,

  CHECK (sender_type <> 'user' OR sender_id IS NOT NULL),
  CHECK (sender_type <> 'ai'   OR sender_id IS NULL)
)
INDEX messages (room_id, created_at DESC, id DESC) WHERE deleted_at IS NULL
```

- **Keyset pagination** על `(created_at, id)`, לא `OFFSET`. אותו index משרת גם את ספירת ה-unread.
- **Soft delete** — מחיקה קשה הייתה שוברת את הקשר ה-AI ואת רצף השיחה.
- ה-`id` נוצר **בקליינט**, כדי לאפשר optimistic UI ו-dedup מול אירוע ה-realtime.

### 3.5 AI

```sql
ai_runs (
  id uuid PK,
  room_id            uuid FK NOT NULL,
  trigger_message_id uuid FK,
  requested_by       uuid FK NOT NULL,
  status text NOT NULL DEFAULT 'queued'
         CHECK (status IN ('queued','running','succeeded','failed')),
  model text,
  prompt_tokens int, completion_tokens int,
  context_message_count int,
  error_code text, error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz, finished_at timestamptz
)

-- המנעול: ריצה פעילה אחת לחדר, נאכף ע"י ה-DB
CREATE UNIQUE INDEX ai_runs_one_active_per_room
  ON ai_runs (room_id) WHERE status IN ('queued','running');

INDEX ai_runs (requested_by, created_at DESC)
INDEX ai_runs (created_at DESC) WHERE status = 'failed'

app_settings (
  id smallint PK DEFAULT 1 CHECK (id = 1),
  ai_system_prompt text NOT NULL,
  ai_enabled boolean NOT NULL DEFAULT true,
  updated_at, updated_by uuid FK
)
```

**`created_at` הוא קריטי, לא נוי.** ריצה ב-`queued` עדיין לא התחילה, כלומר `started_at IS NULL`. stale-check שבודק מול `started_at` **לא יתפוס אותה**, והחדר יינעל לצמיתות. הבדיקה רצה מול `created_at` בלבד.

כל שאר הפרמטרים (model, temperature, trigger mode, context window, rate limits) יושבים ב-env ולא ב-DB — ראה `PHASE3.md`.

### 3.6 שלב 2

```sql
conversations (
  id uuid PK,
  user_a_id uuid FK NOT NULL, user_b_id uuid FK NOT NULL,
  last_message_at timestamptz, created_at,
  CHECK (user_a_id < user_b_id),
  UNIQUE (user_a_id, user_b_id)
)

direct_messages (
  id uuid PK, conversation_id uuid FK NOT NULL,
  sender_id uuid FK NOT NULL,
  content text NOT NULL, created_at, deleted_at
)
INDEX direct_messages (conversation_id, created_at DESC, id DESC)

conversation_reads (
  conversation_id uuid FK, user_id uuid FK,
  last_read_at timestamptz DEFAULT now(),
  PRIMARY KEY (conversation_id, user_id)
)
-- RLS: both participants read both rows ("נקרא", 20261112000020); writes = RPC only

push_subscriptions (
  id uuid PK, user_id uuid FK NOT NULL,
  endpoint text UNIQUE NOT NULL, p256dh text NOT NULL, auth text NOT NULL,
  user_agent text, failed_count int DEFAULT 0,
  created_at, last_used_at, disabled_at
)
```

`CHECK (user_a_id < user_b_id)` נותן ייחודיות של שיחת 1:1 בעמודה אחת — בלי טבלת participants, ו-RLS הופך ל-`auth.uid() IN (user_a_id, user_b_id)`.

### 3.6.1 מעקב הרשמה מוקדמת (07.12.2026)

```sql
early_access_events (
  id bigint PK, created_at, event text NOT NULL, -- landing_view / landing_scroll / landing_cta / landing_video / landing_faq / signup_view / signup_error / signup_ok / google_click / google_ok / google_error
  detail, visitor_id, source, device, referrer text  -- טוקנים קצרים בלבד (early_access_token)
)
early_access_signups (
  user_id uuid PK FK auth.users ON DELETE CASCADE, created_at,
  method text ('email' | 'google'), source, visitor_id, existing_account boolean
)
-- RLS forced, no policies, no grants. Writes: track_early_access_event (anon), the auth.users trigger
-- (email, user metadata early_access), record_early_access_signup (authenticated, Google callback).
-- Reads: early_access_stats(p_days) — service_role only, via /api/early-access/stats (password).
```

דף הנחיתה (`early-access/`, דומיין אחר) שולח אירועים ב-`sendBeacon` כ-`text/plain` ל-`POST /api/early-access/track` (בלי preflight; תמיד 204; בוטים מסוננים לפי User-Agent). אירועי ההצלחה והשגיאה נרשמים בשרת (`signUp`, `/auth/callback`) ב-`after()`, דרך client אנונימי בלי session (`lib/supabase/anon.ts`), כך שהמעקב לא מאט ולא שובר הרשמה. הדשבורד (`early-access-stats/`, פרויקט Vercel נפרד) קורא את `GET /api/early-access/stats` עם `Authorization: Bearer <EARLY_ACCESS_STATS_PASSWORD>`.

**לידים (09.12.2026, migration `20261209000001_early_access_leads`).** `early_access_leads`: שורה לכל אימייל (נשמר באותיות קטנות, `UNIQUE`): שם (2-120), טלפון (ספרות עם `+` אופציונלי, 9-15), `consent_at` ו-`consent_text` (גרסת הנוסח שאושר, `landing-2026-12-09`), טופס (`hero`/`dialog`), מקור, מזהה מבקר, מכשיר. RLS מופעל עם FORCE וללא grants. הכתיבה: `submit_early_access_lead` (service_role בלבד, כדי שהמפתח הציבורי לא יוכל לכתוב ישירות), מחזירה `new`/`existing`, בלי לדרוס פרטים קיימים; `RATE_LIMITED` אחרי 5 לידים חדשים למבקר בשעה או 300 בסך הכול ב-10 דקות (חסם לשטף, לא הגנה מבוטים נחושים). הקריאה: `early_access_leads(p_days)` (service_role בלבד). הטופס שולח `POST /api/early-access/lead` (JSON כ-`text/plain`, בלי preflight; CORS פתוח): הבדיקות ב-`lib/early-access/lead.ts` (שם שמתחיל ב-`= + - @` נדחה בגלל הזרקת נוסחאות ב-CSV; שדה פיתיון `hp` מלא = הצלחה מדומה בלי שמירה), הלקוח לוקח `createAdminClient()` ולכן דורש `SUPABASE_SERVICE_ROLE_KEY` בפרודקשן. התשובה זהה לליד חדש ולקיים. נוספו אירועים: `lead_start` (מהדף), `lead_ok` / `lead_error` (מהשרת). `/api/early-access/stats` מחזיר גם `leads` (סיכומים, לפי יום, מקור וטופס, והרשימה עד 5000). הדשבורד מציג, מעבר לפאנל הקודם, את הלידים עם חיפוש וייצוא (טלפון נכתב ל-CSV כ-`="05…"` כדי ש-Excel לא יאבד את ה-0, וטקסט שמתחיל ב-`= + - @` מקבל גרש).

**Meta Pixel (30.12.2026, migration `20261230000001_signup_attribution`).** פיקסל `2756007871539415`, נטען רק כש-`location.hostname` הוא `stugether.net` או תת-דומיין שלו (בלי localhost ו-preview). האתר: `components/analytics/meta-pixel.tsx` ב-root layout (קוד הבסיס = `PageView` ראשון; `PageView` נוסף בכל שינוי `pathname`, לא בטעינה הראשונה), והקריאות ב-`lib/analytics/meta-pixel.ts` (מחכות עד 10 שניות לטעינת הקוד). `StartRegistration` (custom) בפוקוס על שדה ב-`/signup` או בלחיצה על Google שם, לא ב-`/login`. `CompleteRegistration`: `components/analytics/signup-conversion.tsx` בדף ה-onboarding (הדף הראשון של כל חשבון חדש) קורא ל-`claimSignupConversion` (server action), שמריץ את `claim_signup_conversion(p_attribution jsonb)`: מסמן `profiles.signup_conversion_at` ושומר את מקור המודעה רק אם העמודה ריקה, ומחזיר true פעם אחת. חשבונות שהיו לפני ה-migration סומנו כבר (`= created_at`) ולא יפעילו את האירוע. Advanced Matching: מייל ו-`external_id` תמיד, שם רק מ-Google; `eventID = reg_<id>`. מקור המודעה: `utm_source/medium/campaign/content/term`, `fbclid`, `landing_at` נשמרים ב-`localStorage` (`sg_attribution`), וכל כניסה עם פרמטרים חדשים מחליפה את כל הסט (המקור האחרון, 31.12.2026); דף הנחיתה מעביר אותם בקישורי ההרשמה (דומיין אחר). העמודות ב-`profiles` גלויות לבעל החשבון ול-Super Admin, לא ב-`public_profiles`, נעולות לכתיבה ישירה (`guard_profile_account_columns`) ומתנקות במחיקת חשבון. דף הנחיתה: קוד הבסיס ב-`<head>` של שני הדפים; `ViewContent` הוסר (31.12.2026), וכפתורי ההרשמה נפתחים באותה לשונית (בלי `target=_blank`, בגלל הדפדפן של אינסטגרם).

### 3.7 Unread — למה `last_read_at` ולא counter

|        | `last_read_at` (נבחר)     | counter ב-DB                   |
| ------ | ------------------------- | ------------------------------ |
| כתיבה  | שורה אחת בכניסה לחדר      | trigger בכל הודעה × כל חבר     |
| נכונות | נגזר מהאמת                | נשבר במחיקה רכה, דורש backfill |
| קריאה  | `COUNT(*)` מול index קיים | `SELECT` אחד                   |

בסדר גודל של אלפי משתמשים ה-`COUNT` זול. כדי למנוע N שאילתות בדשבורד — RPC אחד `get_unread_summary()` שמחזיר את כל החדרים (ובשלב 2 גם השיחות) בקריאה אחת.

---

## 4. אבטחה ו-RLS

### 4.1 עקרונות

1. RLS `ENABLE` + `FORCE` על **כל** הטבלאות. `anon` קורא רק את הקטלוג האקדמי.
2. מפתח Gemini ו-service role key — **server-side בלבד**, לעולם לא `NEXT_PUBLIC_*`.
3. הודעות AI נכתבות **רק** ב-service role. אין מסלול שבו קליינט מייצר `sender_type='ai'`.
4. Super Admin עובד דרך policies, לא דרך service role — כדי שכל פעולה תעבור דרך ה-DB עם זהות אמיתית.

### 4.2 Helper functions

כולן `SECURITY DEFINER STABLE`. **`DEFINER` הוא חובה**: policy על `room_members` שמפנה ל-`room_members` נכנסת ל-infinite recursion.

```sql
is_room_member(p_room_id uuid) -> boolean
  -- חבר פעיל: EXISTS(room_members WHERE user_id = auth.uid() AND left_at IS NULL)
  -- לא בודק את rooms.status

can_post_in_room(p_room_id uuid) -> boolean
  -- is_room_member(p_room_id) AND rooms.status = 'active'

is_super_admin() -> boolean
  -- profiles.role = 'super_admin' AND is_active

is_conversation_participant(p_id uuid) -> boolean   -- שלב 2
```

**הפרדת קריאה מכתיבה היא החלטה מכוונת.** חדר `closed` הוא **קריאה בלבד, לא היעלמות** (הסטטוס `archived` בוטל ב-20261112000014). אילו `is_room_member` הייתה בודקת גם את `status`, ארכוב חדר היה מוחק בפועל את כל הלמידה מהמסך של הסטודנטים. (המחיקה היחידה של חדר היא כשהבעלים עוזב — `leave_room`, `20261112000003_owner_leave_deletes_room`: התראת `room_deleted` לשאר החברים, broadcast `room_deleted` בערוץ החדר, ו-`DELETE` שמנקה הכל ב-cascade. קבצי `room-files` נמחקים ב-Storage API מה-Server Action.)

### 4.3 Policies

| טבלה                                       | פעולה           | תנאי                                                                                  |
| ------------------------------------------ | --------------- | ------------------------------------------------------------------------------------- |
| `institutions` / `departments` / `courses` | SELECT          | `is_active` — פתוח למאומתים                                                           |
|                                            | INSERT / UPDATE | `is_super_admin()`                                                                    |
| `profiles`                                 | SELECT          | `id = auth.uid()` OR `is_super_admin()` OR חולק קורס (פרופיל ציבורי)                  |
|                                            | UPDATE          | `id = auth.uid()`, בלי `role` (נאכף ב-trigger)                                        |
| `enrollments`                              | ALL             | `user_id = auth.uid()` · SELECT גם למי שחולק קורס                                     |
| `rooms`                                    | SELECT          | `is_room_member(id)` OR `is_super_admin()`                                            |
|                                            | INSERT          | `created_by = auth.uid()` AND רשום לקורס                                              |
|                                            | UPDATE          | `owner` בחדר OR `is_super_admin()`                                                    |
| `room_members`                             | SELECT          | `is_room_member(room_id)`                                                             |
|                                            | UPDATE          | `user_id = auth.uid()` — רק `last_read_at`, `left_at`                                 |
| `room_invitations`                         | SELECT          | מזמין OR מוזמן OR `is_room_member(room_id)`                                           |
|                                            | INSERT          | `inviter_id = auth.uid()` AND `is_room_member(room_id)`                               |
|                                            | UPDATE          | דרך RPC בלבד                                                                          |
| **`messages`**                             | **SELECT**      | **`is_room_member(room_id)`** — כולל חדר סגור                                         |
|                                            | **INSERT**      | **`can_post_in_room(room_id)` AND `sender_id = auth.uid()` AND `sender_type='user'`** |
|                                            | **UPDATE**      | **אין policy למשתמשים.** service role בלבד                                            |
|                                            | DELETE          | אין. מחיקה רכה דרך RPC                                                                |
| `ai_runs`                                  | SELECT          | `is_room_member(room_id)` OR `is_super_admin()`                                       |
|                                            | INSERT / UPDATE | RPC / service role בלבד                                                               |
| `app_settings`                             | SELECT          | מאומת (צריך לדעת אם ה-AI פעיל)                                                        |
|                                            | UPDATE          | `is_super_admin()`                                                                    |

**אין UPDATE policy למשתמשים על `messages` במכוון.** UPDATE פתוח — גם אם מוגבל לבעלות ולחלון זמן — מאפשר גם לשנות את `content`, בסתירה להנחה "אין עריכת הודעות". מחיקה רכה עוברת ב-RPC ייעודי (§6.5).

### 4.4 Realtime Authorization

Policies על `realtime.messages` כך שרק חבר חדר יכול לעשות `subscribe` ל-`room:{id}`.

**בלי זה ה-Broadcast וה-Presence פתוחים לכל משתמש מחובר שמנחש UUID של חדר.** RLS על הטבלאות אינו מכסה את ערוצי ה-Realtime — זו נקודת כשל נפוצה.

### 4.5 Storage

Bucket `avatars`, policy לפי prefix: משתמש כותב רק תחת `{auth.uid()}/`. קריאה פתוחה למאומתים. מגבלת 2MB ו-mime type נאכפות ב-bucket config **וגם** ב-`lib/storage/`.

---

### מחיקת חשבון וניקוי יומי (20261224000003)

- `request_account_deletion` / `cancel_account_deletion`: קובעים `deletion_requested_at` ו-`is_active` של הקורא בלבד (חריג מפורש ב-trigger השומר). ה-layout של `(app)` מפנה ל-`/account-deletion`.
- `GET /api/cron/daily` (Vercel Cron, `vercel.json`, `Authorization: Bearer $CRON_SECRET`): מוחק תמונות ו-`auth.admin.deleteUser` לבקשות מעל 14 יום, ומריץ `purge_deleted_messages`.
- `profiles` כבר לא תלוי ב-FK ל-`auth.users`; ה-trigger `on_auth_user_deleted` מאנונם או מוחק את הפרופיל, גם במחיקה ידנית מהדשבורד.
- עמודות `terms_*`, `marketing_consent_at`, `deletion_requested_at`, `deleted_at` נכתבות רק דרך RPC. `phone` נערך ע"י בעליו, ואינו ב-`public_profiles`.

## 5. Realtime

| Channel                         | תוכן                                                                                                                                               | הרשאה       |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| `room:{roomId}`                 | Presence (מי מחובר) · postgres_changes על `messages` (INSERT/UPDATE) · Broadcast `typing`                                                          | חבר חדר     |
| `user:{userId}`                 | הזמנה חדשה, עדכון unread — מזין את הדשבורד                                                                                                         | הבעלים בלבד |
| `dm:{conversationId}` _(שלב 2)_ | postgres_changes על `direct_messages` · Broadcast `message_deleted` (id) · Broadcast `read` (`user_id`, `last_read_at`) מ-`mark_conversation_read` | משתתף בשיחה |

- כל הערוצים **private**.
- postgres_changes מספיק ל-MVP. אם יגיע עומס — מעבר ל-`realtime.broadcast_changes()` מטריגר, **בלי שינוי ב-UI**, כי ה-UI מדבר רק עם `useRoomChannel`.
- **Reconciliation:** ההודעה מתווספת אופטימית עם ה-uuid שנוצר בקליינט. אירוע ה-realtime על אותו uuid מחליף את השורה במקום לשכפל.

---

## 6. תכנון ה-AI

### 6.1 Trigger

`@AI` mention או כפתור "שאל את העוזר". **בלבד.**

| אפשרות                | עלות         | רעש UX           | הוכרע |
| --------------------- | ------------ | ---------------- | ----- |
| **mention בלבד**      | נמוכה וצפויה | אין              | ✅    |
| mention + זיהוי שאלות | ×3-5         | false positives  | ✗     |
| כל הודעה              | ×20+         | AI מתפרץ לכל תור | ✗     |

הלקוח משלם על הטוקנים מיום 1, ו-4 אנשים בשיחה מהירה לא רוצים AI שמגיב לכל שורה. `AI_TRIGGER_MODE` ב-env משאיר את הדלת פתוחה לשינוי בלי כתיבה מחדש.

### 6.2 Route אחד

`POST /api/rooms/[id]/messages` — הקליינט קורא **פעם אחת**, ה-trigger מזוהה בצד השרת.

```
export const maxDuration = 60

סינכרוני (לפני ה-response):
  1. zod validate
  2. INSERT messages — עם ה-client של המשתמש, RLS אוכפת can_post_in_room
  3. אם יש trigger -> RPC start_ai_run(room_id, message_id, user_id, limits)  -- admin client
  4. 201 { message, aiStatus }

אסינכרוני:
  5. after(() => runGemini(runId))
```

`aiStatus` ∈ `'started' | 'busy' | 'rate_limited' | 'disabled' | null`

### 6.3 RPCs

**`start_ai_run(p_room_id, p_trigger_message_id, p_requested_by, p_user_limit_per_hour, p_room_limit_per_hour)` — טרנזקציה אחת, `SECURITY DEFINER`, `EXECUTE` ל-`service_role` בלבד:**

השרת קורא לה עם ה-admin client ומעביר את מגבלות ה-env כפרמטרים. אילו סטודנט יכול היה לקרוא לה ישירות, הוא היה שולח מגבלות משלו.

```sql
1. stale-check:
   UPDATE ai_runs SET status='failed', error_code='stale', finished_at=now()
   WHERE room_id = p_room_id
     AND status IN ('queued','running')
     AND created_at < now() - interval '90 seconds'

2. app_settings.ai_enabled AND rooms.ai_enabled     -> 'disabled'

3. rate limit: COUNT(ai_runs) בשעה האחרונה
   לפי requested_by ולפי room_id                    -> 'rate_limited'

4. INSERT ai_runs (status='queued')      -- 23505   -> 'busy'

5. INSERT messages (sender_type='ai', status='streaming', content='')

6. RETURN { run_id, placeholder_message_id, ai_status }
```

**למה הכל בטרנזקציה אחת:** אם ה-placeholder נכשל אחרי ש-`ai_runs` כבר נכתב, המנעול נשאר תפוס על ריצה שאיש לא יריץ, והחדר חסום עד ה-stale-check הבא. אטומיות מבטלת את המצב הזה לגמרי.

**למה המנעול נרכש לפני ה-response:** אילו כל הלוגיקה הייתה ב-`after()`, ה-`busy` לעולם לא היה מגיע לקליינט ולא היה אפשר להציג "העוזר עונה כרגע".

**`accept_room_invitation(p_invitation_id)` — `SECURITY DEFINER`:**

```sql
1. SELECT ... FROM rooms WHERE id = ... FOR UPDATE      -- נעילת השורה
2. invitation.status = 'pending'?                        -> INVITATION_INVALID
3. invitation.expires_at > now()?
   אחרת: UPDATE status='expired'                         -> INVITATION_EXPIRED
4. COUNT(room_members WHERE left_at IS NULL) < 4?        -> ROOM_FULL
5. INSERT room_members + UPDATE invitation status='accepted'
```

**תוקף בלי cron:** אין job שמסמן הזמנות שפג תוקפן, ולכן התוקף נאכף **בשתי נקודות** — ב-RPC, ובשאילתת "הזמנות ממתינות" שמסננת `status='pending' AND expires_at > now()`. בלי שתיהן, `status='pending'` לבדו משקר.

**`soft_delete_message(p_message_id)` — `SECURITY DEFINER`:**
מאמת `sender_id = auth.uid()` ו-`created_at > now() - interval '5 minutes'`, וכותב `deleted_at` **בלבד**. `content` לא ניתן לשינוי בשום מסלול.

**`get_unread_summary()`** — כל החדרים והשיחות בקריאה אחת.

### 6.4 Concurrency ו-stale — למה אין cron

| בעיה                               | פתרון                                                    |
| ---------------------------------- | -------------------------------------------------------- |
| שני סטודנטים שולחים `@AI` כמעט יחד | המנעול ב-DB. השני מקבל `busy`                            |
| הקשר לא עדכני                      | ההקשר נלקח **ברגע תחילת הריצה**, אחרי שההודעות כבר נכתבו |
| ריצה שקרסה נועלת את החדר           | stale-check lazy בתוך `start_ai_run`                     |

`maxDuration=60` מבטיח שריצה לגיטימית לא חורגת מ-90 שניות, ולכן `created_at` בטוח כקריטריון יחיד.

**Trade-off מודע:** בלי cron, ריצה תקועה משתחררת רק כשמישהו מנסה שוב — לא אוטומטית. מכיוון שהמשתמש שנתקע ינסה שוב תוך שניות, זה מספיק ל-MVP וחוסך תשתית שלמה. cron אמיתי ב-`PHASE3.md`.

### 6.5 ניהול הקשר

```
[system prompt]
[מטא: שם הקורס · נושא החדר · שמות המשתתפים]
[N ההודעות האחרונות — deleted_at IS NULL]
```

- `N` = `AI_CONTEXT_MESSAGES` (ברירת מחדל 30), עם **תקרת tokens קשיחה** `AI_MAX_INPUT_TOKENS` (~8000). התקרה גוברת על `N`.
- **אין סיכום מתגלגל** ב-MVP. שיחה ארוכה מאבדת את ההיסטוריה הרחוקה — מגבלה מקובלת, ראה `PHASE3.md`.

**עלות לחדר — נוסחה, לא מספר:**

```
עלות_לתשובה = (prompt_tokens × מחיר_input) + (completion_tokens × מחיר_output)
```

טיפוסי: ~3-4k input, ~400-600 output. ב-Gemini Flash זה שברירי סנט לתשובה.
**המספר האמיתי נמדד בפועל** דרך `ai_runs.prompt_tokens/completion_tokens` ומוצג בדשבורד האדמין. מחירונים משתנים, המדידה לא.

### 6.6 Streaming

**מומש: placeholder + UPDATE סופי, ומ-30.12.2026 גם UPDATE-ים של התקדמות.** בזמן ש-Gemini כותב, `lib/ai/run.ts` כותב לשורת ה-placeholder את הטקסט שנצבר, לכל היותר פעם ב-600ms (עדכון אחד בכל רגע, תמיד הטקסט האחרון, רק כל עוד `status='streaming'`), כך שהתשובה נבנית מול הסטודנטים דרך אותו postgres_changes UPDATE. ה-UPDATE הסופי מחכה לעדכון האחרון. בלי שינוי בסכמה ובקליינט (הבועה כבר מציגה טקסט של הודעה ב-`streaming`). ההקשר נבנה במקביל: שם הקורס, קובץ התרגיל וההודעות האחרונות בבת אחת.

1. שורת ה-placeholder כבר קיימת מ-`start_ai_run` → כולם רואים "העוזר כותב…" דרך postgres_changes
2. השרת צובר את ה-stream מ-Gemini דרך callback **`onChunk`** — כרגע no-op
3. בסיום: `UPDATE` אחד עם הטקסט המלא ו-`status='complete'`

**נקודת השדרוג — לשמור עליה:** ה-`onChunk` קיים בקוד מיום 1. שדרוג ל-chunks ב-Broadcast הוא מילוי ה-callback + subscriber בקליינט. **בלי שינוי בסכמה ובלי שבירת UI** — שורת `status='streaming'` נשארת בדיוק כפי שהיא. כל מימוש שיפר את הגבול הזה מייקר את השדרוג פי כמה.

|               | placeholder + UPDATE (נבחר) | chunks ב-Broadcast         |
| ------------- | --------------------------- | -------------------------- |
| מסלולי נתונים | אחד                         | שניים, דורש reconciliation |
| מצטרף באמצע   | רואה נכון                   | לא רואה עד ה-UPDATE        |
| חוויה         | "כותב…" ואז התשובה          | הקלדה חיה                  |
| שעות          | 1.75                        | +4                         |

### 6.7 טיפול בשגיאות

| כשל                         | טיפול                                                         |
| --------------------------- | ------------------------------------------------------------- |
| Gemini מחזיר שגיאה          | `messages.status='failed'`, טקסט בעברית, `ai_runs.error_code` |
| stream נקטע באמצע           | **הטקסט החלקי נשמר** + "(נקטע)" + `status='failed'`           |
| timeout / crash של הפונקציה | ה-run נשאר `running` → משוחרר ב-stale-check הבא               |
| rate limit                  | `aiStatus='rate_limited'`, הודעה בעברית, ההודעה עצמה נשמרת    |

בכל `failed` מופיע כפתור "נסה שוב": `POST /api/rooms/[id]/ai-retry` עם מזהה הודעת ה-AI. ה-route מוצא את ה-`trigger_message_id` של הריצה ומריץ שוב את אותו `start_ai_run` (נעילה, rate limit ו-busy זהים). רק מי ששאל יכול לנסות שוב, כי ה-RPC מקבל רק הודעת trigger של המבקש. כל כשל נרשם ל-Sentry **וגם** ל-`ai_runs.error_*` — Sentry לדיבאג, ה-DB לדשבורד האדמין.

### 6.8 System prompt (טיוטה)

נשמר ב-`app_settings.ai_system_prompt`, ניתן לעריכה ע"י Super Admin. זו ברירת המחדל מה-migration; בפרודקשן קובע מה שהאדמין שמר. `lib/ai/context.ts` מוסיף אחריו רק את התרגיל שעל הלוח (טקסט + הקובץ) והנחיית פורמט לנוסחאות, **בלי** כללי התנהגות משלו, כדי שהפרומפט של האדמין לא יידרס (CR 29.12.2026: עד אז נוספה בסוף השורה "לא מוסרים פתרון מלא", והיא גברה על הפרומפט).

```
אתה שותף למידה בחדר לימוד קבוצתי של 2 עד 4 סטודנטים בקורס "{course_name}".
נושא החדר: {room_topic}. המשתתפים: {participant_names}.

- ענה בעברית, אלא אם פנו אליך בבירור בשפה אחרת.
- יש כמה דוברים בשיחה. פנה אליהם בשם כשזה רלוונטי, ושים לב כשהם חלוקים.
- הנחה והסבר. אל תמסור פתרון מלא למטלה מוערכת — עזור להם להגיע אליו.
- ענה קצר. זו שיחה, לא מאמר. אם צריך הרחבה, שאל אם רוצים.
- אם אינך בטוח, אמור זאת. אל תמציא מקורות, נוסחאות או עובדות.
- הישאר בנושא הקורס.
```

---

## 7. Observability

|               |                                                             |
| ------------- | ----------------------------------------------------------- |
| **Sentry**    | client + server. כל exception ב-route handlers וב-`after()` |
| **`ai_runs`** | כל ריצה, כולל טוקנים ושגיאות — מזין את דשבורד האדמין        |
| **לוגים**     | structured, עם `room_id` ו-`run_id` בכל שורה במסלול ה-AI    |

חיוני ל-4 חודשי התחזוקה: כשמגיע דיווח "העוזר לא ענה", צריך להגיע מהחדר לריצה לשגיאה בלי לנחש.

---

## 8. מבנה תיקיות

```
app/
  (auth)/            הרשמה, התחברות
  (app)/             דשבורד, קורסים, חדרים, פרופיל
  admin/             Super Admin
  api/rooms/[id]/messages/route.ts
components/          UI בלבד — אין supabase.from()
lib/
  supabase/          client / server / admin
  repositories/      roomsRepo, messagesRepo, invitationsRepo, coursesRepo…
  ai/                gemini client, context builder, prompt
  storage/           uploadAvatar, getPublicUrl
hooks/
  useRoomChannel.ts  הגבול היחיד מול Realtime
supabase/
  migrations/
  seed.sql
```

---

## 9. Spike ל-Web Push (שלב 2, לפני מימוש)

**מה בודקים:** הרשמה והרשאות · התקנת service worker · התראה כשהטאב סגור · כשהמכשיר נעול · אחרי 24 שעות רדום · endpoint שפג תוקפו (410 → `disabled_at`).

**מכשירים:** iOS Safari (**הקריטי** — דורש PWA + Add to Home Screen, ואין הרשאה בלי user gesture) · Android Chrome · Desktop Chrome / Safari / Firefox.

**הצלחה:** ≥90% מסירה תוך 30 שניות ב-Android ובדסקטופ, **וגם** iOS עובד לפחות במסלול PWA מלא.

**כישלון:** fallback ל-badge בתוך האפליקציה בלבד, ו-Web Push עובר ל-`PHASE3.md` כ-Change Request.

**הספייק קצוב בזמן. לא מתחילים מימוש לפני שהתוצאה ידועה.**

---

## 10. משתני סביבה

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY        # server בלבד
GEMINI_API_KEY                   # server בלבד
GEMINI_MODEL
AI_TRIGGER_MODE                  # mention
AI_CONTEXT_MESSAGES              # 30
AI_MAX_INPUT_TOKENS              # 8000
AI_MAX_OUTPUT_TOKENS
AI_RATE_LIMIT_USER_PER_HOUR
AI_RATE_LIMIT_ROOM_PER_HOUR
NEXT_PUBLIC_SENTRY_DSN
SENTRY_AUTH_TOKEN
SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID   # ל-Supabase CLI מקומי (supabase/.env), לא ל-Next
SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET
EARLY_ACCESS_STATS_PASSWORD     # server בלבד; הסיסמה של דשבורד ההרשמה המוקדמת (ריק = כבוי)
CRON_SECRET                     # server בלבד; Vercel Cron שולח אותו ל-/api/cron/daily (ריק = כבוי)
SIGNUP_OPEN                     # 0 = ההרשמה סגורה; אחרת (גם לא מוגדר) פתוחה (lib/auth/signup-gate.ts). שינוי דורש deploy
```

**Google:** הספק מוגדר ב-`[auth.external.google]` ב-`supabase/config.toml` (כבוי כברירת מחדל מקומית — ה-CLI לא עולה בלי client_id). ב-production: Supabase Dashboard → Authentication → Providers → Google, ו-`<site>/auth/callback` ב-Redirect URLs. ב-Google Cloud Console ה-redirect הוא `https://<project>.supabase.co/auth/v1/callback`. ההתחברות עצמה: `signInWithGoogle` ב-`lib/auth/actions.ts` → Google → `/auth/callback` (PKCE) → `/dashboard`, וה-layout של `(app)` שולח סטודנט בלי `onboarded_at` ל-`/onboarding`.

`.env.example` מכיל את השמות בלבד, ללא ערכים.

---

## 11. בדיקות אימות

### RLS (M1)

| #   | תרחיש                                                | ציפייה            |
| --- | ---------------------------------------------------- | ----------------- |
| 1   | לא-חבר: `SELECT messages`                            | 0 שורות           |
| 2   | לא-חבר: `subscribe room:{id}`                        | נדחה              |
| 3   | קליינט: `INSERT` עם `sender_type='ai'`               | נדחה              |
| 4   | חבר שעזב (`left_at`): `SELECT messages`              | 0 שורות           |
| 5   | **חבר בחדר `closed`: `SELECT messages`**             | **כל ההיסטוריה**  |
| 6   | **אותו חבר: `INSERT messages`**                      | **נדחה**          |
| 7   | `UPDATE messages` ישיר                               | נדחה — אין policy |
| 8   | `soft_delete_message` על הודעה של אחר / מלפני 10 דק׳ | נדחה              |
| 9   | סטודנט מול policy של אדמין                           | נדחה              |
| 10  | Super Admin: `SELECT messages`                       | 0 שורות (פרטיות)  |

### Concurrency (M3 / M5)

| #   | תרחיש                                             | ציפייה                                         |
| --- | ------------------------------------------------- | ---------------------------------------------- |
| 11  | שני אישורים במקביל לחדר עם 3 חברים                | אחד נכנס, שני `ROOM_FULL`                      |
| 12  | הזמנה עם `expires_at` בעבר                        | לא ב"ממתינות", `accept` → `INVITATION_EXPIRED` |
| 13  | שני `@AI` בפער 100ms                              | ריצה אחת, תשובה אחת, שני `busy`                |
| 14  | `running` מלפני 2 דקות                            | משוחרר, ריצה חדשה נוצרת                        |
| 15  | **`queued` עם `started_at IS NULL` מלפני 2 דקות** | **משוחרר גם הוא**                              |
| 16  | `start_ai_run` נכשלת באמצע                        | אין ריצה פעילה, אין placeholder יתום           |

### אבטחה (M7)

| #   | תרחיש                                             | ציפייה   |
| --- | ------------------------------------------------- | -------- |
| 17  | חיפוש `GEMINI` / `SERVICE_ROLE` ב-`.next/static/` | 0 תוצאות |

---

## 12. מצב המימוש — DB (13.09.2026)

ה-DB של שלב 1 ממומש ב-`supabase/migrations/` ונבדק ב-`supabase/tests/` (39/39). **במקרה של סתירה בין סעיף זה לסעיפים 3-6 — סעיף זה מתאר את הקוד בפועל.**

### 12.1 קבצים

| קובץ                                   | תוכן                                                                                           |
| -------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `20260913000001_catalog_and_users.sql` | קטלוג, `profiles`, `enrollments`, triggers של פרופיל                                           |
| `20260913000002_rooms_messages_ai.sql` | חדרים, חברים, הזמנות, הודעות, `ai_runs`, `app_settings`                                        |
| `20260913000003_helpers_and_rls.sql`   | helpers, RLS, `public_profiles`, Realtime Authorization, Storage, publication                  |
| `20260913000004_rpcs.sql`              | כל ה-RPCs                                                                                      |
| `seed.sql`                             | מוסד, 2 מחלקות, 5 קורסים, 5 סטודנטים, אדמין, חדר פעיל, חדר סגור, הזמנה ממתינה והזמנה שפג תוקפה |
| `tests/`                               | `shim.sql` (תאימות Supabase ל-PGlite), `db.mjs`, 5 קבצי בדיקות                                 |

### 12.2 שינויים ותוספות מול הסעיפים הקודמים

| נושא                  | בפועל                                                                                                                                                                                 | למה                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **פרופיל ציבורי**     | policy על `profiles` מחזירה רק את השורה שלך (או הכל לאדמין). סטודנטים אחרים נקראים דרך view `public_profiles` — שם, תמונה, מוסד, מחלקה, שנה, עיר, מסלול, סמסטר, תחביבים, last_seen_at | policy מחזירה שורה שלמה; אי אפשר להגביל עמודות ב-RLS                            |
| **מי רואה פרופיל**    | כל סטודנט פעיל (`p.is_active AND role = student`), עצמי, ואדמין — מאז `20261013000003` (מסך סטודנטים). עד אז: `shares_course_with` או `shares_room_with`                              | מסך הסטודנטים ואחוז ההתאמה דורשים לראות את כל הסטודנטים; `bio` נשאר מחוץ ל-view |
| `profiles.avatar_url` | CHECK: `NULL`, `<own id>/<file>` או `presets/avatar-NN.svg` (אווטאר מוכן, 20261112000002) — נתיב בלבד, לא URL                                                                         | מונע הפניה לשרת חיצוני שכל חבר לכיתה יטען                                       |
| **`rooms`**           | עמודות `archived_by`, `archived_by_admin` (מתוחזקות ב-trigger)                                                                                                                        | בעל חדר לא יכול לבטל ארכוב שעשה אדמין                                           |
| **הודעה מחוקה**       | גלויה רק לשולח. SELECT: `is_room_member AND (deleted_at IS NULL OR sender_id = auth.uid())`                                                                                           | תוכן שנמחק לא נשאר קריא לשאר החדר                                               |
| **INSERT הודעה**      | דורש `created_at = now()`                                                                                                                                                             | אי אפשר לזייף סדר הודעות או unread. **הקליינט לא שולח `created_at`**            |
| **Realtime**          | `public.messages` נוסף ל-publication `supabase_realtime`                                                                                                                              | בלי זה postgres_changes לא יורה בכלל                                            |
| **משתמש מושבת**       | `is_active=false` → כל ה-helpers מחזירים false; trigger משחרר את מקומו בחדרים ומעביר בעלות                                                                                            | משתמש מושבת לא תופס מקום מתוך ה-4                                               |
| **הרשאות טבלה**       | בנוסף ל-RLS, `REVOKE` על כתיבות שלא אמורות לקרות                                                                                                                                      | כתיבה אסורה נכשלת ב-`42501` במקום להשפיע על 0 שורות                             |
| **Storage**           | גם SELECT על `storage.objects` מוגבל לתיקייה שלך                                                                                                                                      | אין listing של תיקיות אחרים. התמונות עצמן נטענות מה-public URL                  |

### 12.3 Helpers

`is_room_member` · `can_post_in_room` · `is_super_admin` · `shares_course_with` · `shares_room_with` · `is_enrolled_in_course` · `can_invite_to_room` · `has_room_membership_row` · `require_active_caller`

### 12.4 RPCs

| RPC                                                                 | נגיש ל-                      | תפקיד                                                                                                                      |
| ------------------------------------------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `start_ai_run`                                                      | **service_role בלבד**        | נעילה + placeholder, טרנזקציה אחת                                                                                          |
| `accept_room_invitation`                                            | authenticated                | נעילת חדר, תוקף, קיבולת                                                                                                    |
| `decline_room_invitation` · `revoke_room_invitation`                | authenticated                | מוזמן / מזמין                                                                                                              |
| `get_pending_invitations`                                           | authenticated                | מסונן לפי `expires_at`                                                                                                     |
| `soft_delete_message`                                               | authenticated                | הודעה עצמית, 5 דקות                                                                                                        |
| `mark_room_read` · `get_unread_summary`                             | authenticated                | unread                                                                                                                     |
| `leave_room` · `remove_room_member`                                 | authenticated                | עזיבה / הסרה ע"י owner. owner שעוזב — הבעלות עוברת לחבר הוותיק; אם לא נשאר אף אחד החדר נמחק (`{room_deleted, file_paths}`) |
| `delete_room`                                                       | authenticated                | owner בלבד: התראה לחברים, broadcast `room_deleted`, מחיקה (`{room_deleted, file_paths}`)                                   |
| `touch_room_presence(room, leaving)`                                | authenticated                | "אני בתוך החדר": מסך החדר כל 45 שניות, ו-`sendBeacon` ביציאה. `room_members.last_in_room_at`, בתוקף 150 שניות              |
| `submit_report(type, id, reason, detail)`                           | authenticated                | דיווח; בודק שהמדווח רואה את היעד ומעתיק את ההודעה בשרת (`reports`)                                                         |
| `admin_open_report` · `admin_handle_report` · `admin_log_user_view` | super_admin בלבד             | קריאת תוכן דיווח וטיפול; כל פעולה נרשמת ב-`admin_audit_log`                                                                |
| `set_room_status` · `update_room`                                   | authenticated                | owner או אדמין                                                                                                             |
| `admin_room_stats` · `admin_global_stats`                           | authenticated (בודקות אדמין) | מספרים בלבד, בלי תוכן הודעות                                                                                               |
| `admin_usage_stats(p_days)`                                         | authenticated (בודקת אדמין)  | מסך "שימוש": סדרה יומית + מובילים, 1-365 ימים, ספירות בלבד (20261111000001)                                                |
| `admin_usage_heatmap(p_days)`                                       | authenticated (בודקת אדמין)  | פעולות לפי יום בשבוע × שעה (שעון ישראל), ספירות בלבד (20261114000001)                                                      |
| `admin_user_details(p_user_id)`                                     | authenticated (בודקת אדמין)  | פופאפ פרטי משתמש: פרופיל, מייל מ-`auth.users`, ספירות פעילות, קורסים, חדרים. בלי תוכן ובלי שותפי שיחה (20261114000002)     |
| `admin_user_emails(p_user_ids)`                                     | authenticated (בודקת אדמין)  | מיילים מ-`auth.users` לרשימת המשתמשים, עד 2000 מזהים לקריאה (20261114000003)                                               |
| `complete_onboarding`                                               | authenticated                | תשובות שאלון ההרשמה + רישום לקורסים + `onboarded_at`, טרנזקציה אחת (20261027000001)                                        |

**אין UPDATE ישיר** למשתמשים על `rooms`, `room_members`, `room_invitations`, `messages`. כל שינוי עובר ב-RPC.

### 12.5 מה חייב להשתנות באפליקציה בגלל זה

1. פרופילים של אחרים נקראים מ-`public_profiles`, לא מ-`profiles`.
2. `avatar_url` שומר נתיב (`<id>/avatar-…`) ו-`lib/storage` הופך אותו ל-URL. **`lib/storage/index.ts` מחזיר כרגע URL — צריך לעדכן.**
3. insert של הודעה בלי `created_at`.
4. route ה-AI קורא ל-`start_ai_run` עם `createAdminClient()`, אחרי שאימת את המשתמש.

### 12.6 מה לא נבדק (אין Docker)

- מרוץ אמיתי בין שני חיבורים (#11, #13) — PGlite הוא חיבור אחד; נבדק ברצף + קיום הנעילה
- `supabase db reset` על ה-image האמיתי, והתחברות עם משתמשי ה-seed
- Realtime ו-Storage של Supabase עצמם (נבדקו רק ה-policies)
- ב-Supabase אמיתי `postgres` אינו superuser — פקודות על `realtime`/`storage` עלולות להתנהג אחרת
