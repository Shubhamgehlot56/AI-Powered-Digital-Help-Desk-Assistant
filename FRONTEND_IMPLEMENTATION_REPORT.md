# Frontend Implementation Report
## Digital Helpdesk - Chapter 4: Implementation

**Project Name:** Digital Helpdesk  
**Date:** May 5, 2026  
**Focus:** Frontend Architecture & Implementation Details

---

## 1. Frontend Technology Stack

### Framework
- **React 19** with Vite as build tool
- Server runs on `http://localhost:8000`

### Styling
- **Tailwind CSS 4.1** for utility-first styling
- **PostCSS 8.5** for CSS processing
- Custom CSS in `src/index.css`
- `tailwind-scrollbar` for custom scrollbars

### State Management
- **Zustand 5.0** for auth state
  - `src/store/authStore.js` → user auth state
  - `src/store/adminauthstore.js` → admin auth state
- **React Hooks** for component-level state (`useState`, `useEffect`, `useRef`)

### Key Libraries
| Library | Version | Purpose |
|---------|---------|---------|
| axios | 1.13.5 | HTTP client for API calls |
| react-router-dom | 7.13.0 | Client-side routing |
| react-hot-toast | 2.6.0 | Toast notifications |
| react-icons | 5.5.0 | Icon library |
| react-markdown | 10.1.0 | Markdown rendering |
| remark-gfm | 4.0.1 | GitHub-flavored markdown support |
| rehype-highlight | 7.0.2 | Syntax highlighting for code blocks |
| @react-oauth/google | 0.13.4 | Google OAuth login |
| framer-motion | 12.38.0 | Landing page animations |
| socket.io-client | 4.8.3 | (Dependency listed, not currently used) |

### Dev Dependencies
- ESLint with React hooks and refresh plugins
- Vite for fast development and optimized builds
- Tailwind CSS PostCSS plugin

---

## 2. Project Structure

```
src/
├── components/
│   ├── HomeComponents/
│   │   ├── Sidebar.jsx              # Chat history, public chats sidebar
│   │   ├── Header.jsx               # Top bar, desk selector, profile, settings
│   │   ├── ChatArea.jsx             # Chat message display, markdown rendering
│   │   ├── ChatInput.jsx            # Message input, voice input, send button
│   │   ├── UserPromptSettings.jsx   # Custom prompt management
│   │   └── AppointmentUser.jsx      # User appointment booking interface
│   └── AdminComponents/
│       ├── AdminSidebar.jsx         # Admin session management
│       ├── AdminHeader.jsx          # Admin navigation bar
│       ├── AdminMain.jsx            # Draft editor, file upload, AI tools
│       └── AppointmentAdmin.jsx     # Admin availability and appointment management
├── pages/
│   ├── helpdesk.jsx                 # Public landing page
│   ├── Login.jsx                    # User login form
│   ├── SignUp.jsx                   # User registration form
│   ├── Home.jsx                     # Main user chat interface
│   ├── ProfilePage.jsx              # User profile display
│   ├── adminLogin.jsx               # Admin login form
│   ├── AdminSignup.jsx              # Admin registration form
│   ├── AdminDashboard.jsx           # Admin main interface
│   ├── KnowledgeBase.jsx            # Document upload and management
│   ├── QaDashboard.jsx              # Question moderation interface
│   ├── ProfilePageAdmin.jsx         # Admin profile display
│   └── AppointmentAdmin.jsx         # Admin appointment workflow (deprecated duplicate)
├── routes/
│   └── RoleRoute.jsx                # Protected route wrapper for user/admin roles
├── store/
│   ├── authStore.js                 # User auth state (zustand)
│   └── adminauthstore.js            # Admin auth state (zustand)
├── utils/
│   ├── authStorage.js               # User token localStorage management
│   └── adminauthStorage.js          # Admin token localStorage management
├── api.js                           # User axios instance with auth interceptors
├── apiAdmin.js                      # Admin axios instance with auth interceptors
├── App.jsx                          # Route definitions and auth initialization
├── main.jsx                         # App entry point and provider setup
└── index.css                        # Global styles
```

---

## 3. Main Pages / Screens

### Public Pages

#### Landing Page (`HelpDeskLanding`)
- **Route:** `/`
- **Features:** Hero section, feature cards, navigation links to auth pages
- **Navigation:** Links to login, signup, admin login, admin signup

#### User Login (`Login`)
- **Route:** `/login`
- **Features:** Username/password login, Google OAuth login
- **API:** POST `/auth/login`, POST `/auth/google-login`
- **State:** Form validation, loading state, error display

#### User Signup (`SignUp`)
- **Route:** `/signup`
- **Features:** Username/email/password registration, Google OAuth signup
- **API:** POST `/auth/register`, POST `/auth/google-login`
- **State:** Form validation, error handling

#### Admin Login (`AdminLogin`)
- **Route:** `/adminLogin`
- **Features:** Email/password login for admins
- **API:** POST `/admin-auth/login`
- **State:** Loading state, error display

#### Admin Signup (`AdminSignup`)
- **Route:** `/adminSignup`
- **Features:** Name/email/password/secret-key registration for admins
- **API:** POST `/admin-auth/register`
- **State:** Form validation, error handling, loading

### Protected User Pages

#### Home (Chat Interface) (`Home`)
- **Route:** `/home`, `/c/:chatId`
- **Features:**
  - Chat session management (create, load, delete)
  - Public question browsing
  - Message input with voice support
  - AI response regeneration
  - Human escalation
  - Document download
- **API:** 
  - GET `/user/sessions`
  - GET `/public-questions`
  - POST `/ask`
  - POST `/regenerate/{id}`
  - PUT `/user/questions/{id}/ask-admin`
  - GET `/user/documents/{id}`
  - DELETE `/user/sessions/{id}`
- **State:** Chats array, active chat, messages, input text, desk selection, loading states

#### Profile Page (`ProfilePage`)
- **Route:** `/profile`
- **Features:** Display user info, auth provider, Google ID
- **API:** Uses stored user state

#### Prompt Settings (`UserPromptSettings`)
- **Route:** `/userPromptSettings`
- **Features:** Edit custom prompt behavior
- **API:**
  - GET `/user/prompt`
  - POST `/user/prompt`
  - DELETE `/user/prompt`
- **State:** Prompt text, save/load states, messages

#### User Appointments (`AppointmentUser`)
- **Route:** `/appointmentUser`
- **Features:** 
  - Admin/desk selection
  - Date/time slot selection
  - Book appointment
  - Cancel appointment
  - Reschedule appointment
- **API:**
  - GET `/admin-auth/admins`
  - GET `/appointments/my`
  - GET `/appointments/slots`
  - POST `/appointments/`
  - PUT `/appointments/{id}/cancel`
  - PUT `/appointments/{id}/reschedule`

### Protected Admin Pages

#### Admin Dashboard (`AdminDashboard`)
- **Route:** `/adminDashboard`
- **Features:**
  - Session management (create, rename, delete)
  - Main content editor
  - Access to QA and knowledge base
- **API:**
  - GET `/session/`
  - POST `/session/`
  - PUT `/session/{id}/rename`
  - DELETE `/session/{id}`

#### Admin Main Editor (`AdminMain` component)
- **Features:**
  - Draft text editor with auto-save
  - Audio recording and playback
  - File upload (PDF, MP3, WAV, TXT)
  - Text analysis
  - Text refinement
  - Publish to knowledge base
- **API:**
  - GET `/session/{id}`
  - PUT `/session/{id}`
  - POST `/admin/process-file`
  - POST `/session/analyze`
  - POST `/session/refine`
  - PUT `/session/{id}/enable`
  - PUT `/session/{id}/disable`

#### Knowledge Base (`KnowledgeBase`)
- **Route:** `/knowledgeBase`
- **Features:**
  - Document upload with drag/drop
  - Upload progress tracking
  - Document preview
  - Enable/disable embedding
  - Delete documents
  - Search/filter
- **API:**
  - GET `/admin/documents`
  - POST `/admin/upload`
  - PUT `/admin/documents/{id}/enable`
  - PUT `/admin/documents/{id}/disable`
  - GET `/admin/documents/{id}`
  - DELETE `/admin/documents/{id}`

#### QA Dashboard (`QaDashboard`)
- **Route:** `/qaDashboard`
- **Features:**
  - Question list with filtering
  - Question details view
  - AI answer deletion
  - Human answer editing
  - Public/private toggling
  - Question deletion
- **API:**
  - GET `/admin/questions`
  - GET `/admin/questions/{id}`
  - PUT `/admin/questions/{id}/delete-ai`
  - PUT `/admin/questions/{id}/human-answer`
  - PUT `/questions/{id}/make-public`
  - PUT `/questions/{id}/make-private`
  - DELETE `/admin/questions/{id}`

#### Admin Profile (`ProfilePageAdmin`)
- **Route:** `/profileAdmin`
- **Features:** Display admin info, registration date
- **API:** Uses stored admin state

#### Admin Appointments (`AppointmentAdmin`)
- **Route:** `/appointmentAdmin`
- **Features:**
  - Set availability (time range, duration, recurrence)
  - View slots for a date
  - Delete availability by day or date
  - Confirm appointments
  - Reschedule appointments
  - Cancel appointments
- **API:**
  - GET `/appointments/admin/appointments`
  - GET `/appointments/slots`
  - POST `/appointments/admin/availability`
  - DELETE `/appointments/admin/availability`
  - PUT `/appointments/admin/{id}/confirm`
  - PUT `/appointments/admin/{id}/reschedule`
  - PUT `/appointments/admin/{id}/cancel`

---

## 4. User Flow

### Standard User Journey

```
1. User lands on /
   └─> HelpDeskLanding shows features and login/register options

2. New user: /signup
   └─> Register with username, email, password
   └─> OR use Google OAuth
   └─> Redirects to /login on success

3. Existing user: /login
   └─> Login with credentials
   └─> OR use Google OAuth
   └─> Token stored in localStorage
   └─> User state stored in zustand
   └─> Redirects to /home

4. First time on /home
   └─> App.jsx initAuth() restores user session
   └─> Home.jsx loads /user/sessions (chat history)
   └─> Home.jsx loads /public-questions
   └─> Sidebar displays private chats and public questions

5. Starting a new chat
   └─> Click "New Chat" button
   └─> Sets activeChatId but doesn't save yet
   └─> User types message and sends

6. Sending first message in new chat
   └─> Chat auto-created on backend via POST /ask
   └─> Session added to sidebar
   └─> Request includes: text, session_id, admin_id (desk)
   └─> Response contains: answer, sources, question_id, status

7. Chat interaction options
   ├─> Regenerate: POST /regenerate/{message.id}
   ├─> Ask Human: PUT /user/questions/{id}/ask-admin
   ├─> Book Appointment: Navigate to /appointmentUser
   └─> Copy/Edit: Local UI interactions

8. Appointment booking (/appointmentUser)
   ├─> Select desk/admin from dropdown
   ├─> Select date from calendar
   ├─> Fetch available slots: GET /appointments/slots
   ├─> Select time slot
   ├─> Add optional reason
   └─> POST /appointments/ to book
   └─> Can cancel or reschedule later

9. Custom prompt settings (/userPromptSettings)
   ├─> GET /user/prompt loads current setting
   ├─> POST /user/prompt saves new prompt
   └─> DELETE /user/prompt resets to default

10. View profile (/profile)
    └─> Display user details, auth provider, ID
```

### Admin Journey

```
1. Admin registration (/adminSignup)
   └─> Register with name, email, password, secret key
   └─> Redirects to /adminLogin

2. Admin login (/adminLogin)
   └─> Login with email/password
   └─> Token stored in localStorage
   └─> Admin state stored in zustand
   └─> Redirects to /adminDashboard

3. Admin dashboard (/adminDashboard)
   └─> Loads existing sessions: GET /session/
   └─> Can create new session: POST /session/

4. Session authoring workflow
   ├─> Click session in sidebar to activate
   ├─> AdminMain loads draft: GET /session/{id}
   ├─> Edit draft text
   ├─> Auto-save or manual save: PUT /session/{id}
   │
   ├─> AUDIO/FILE UPLOAD PATH
   │  ├─> Record audio or upload file
   │  ├─> POST /admin/process-file with multipart
   │  ├─> Backend extracts text and detects issues
   │  └─> Draft text updates with highlighted issues
   │
   └─> ANALYSIS PATH
      ├─> Analyze: POST /session/analyze detects language issues
      ├─> Refine: POST /session/refine improves text
      └─> Save to KB: PUT /session/{id}/enable publishes

5. Knowledge base management (/knowledgeBase)
   ├─> GET /admin/documents lists all docs
   ├─> POST /admin/upload for each file (drag/drop or select)
   ├─> PUT /admin/documents/{id}/enable to embed in system
   ├─> PUT /admin/documents/{id}/disable to exclude
   ├─> GET /admin/documents/{id} to preview
   └─> DELETE /admin/documents/{id} to remove

6. Q&A moderation (/qaDashboard)
   ├─> GET /admin/questions lists all questions
   ├─> Filter by status or public flag
   ├─> Select question to view details
   ├─> Options:
   │  ├─> DELETE AI answer: PUT /admin/questions/{id}/delete-ai
   │  ├─> EDIT human answer: PUT /admin/questions/{id}/human-answer
   │  ├─> TOGGLE public/private: PUT /questions/{id}/make-public or make-private
   │  └─> DELETE question: DELETE /admin/questions/{id}

7. Appointment management (/appointmentAdmin)
   ├─> SET AVAILABILITY
   │  ├─> Set start/end time
   │  ├─> Set slot duration (15, 30, 60 min or custom)
   │  ├─> Set recurrence (daily, weekdays, custom days)
   │  └─> POST /appointments/admin/availability
   │
   ├─> VIEW SLOTS
   │  └─> GET /appointments/slots for selected date
   │
   ├─> DELETE AVAILABILITY
   │  └─> DELETE /appointments/admin/availability by day or date
   │
   └─> MANAGE APPOINTMENTS
      ├─> GET /appointments/admin/appointments
      ├─> Confirm pending: PUT /appointments/admin/{id}/confirm
      ├─> Reschedule: PUT /appointments/admin/{id}/reschedule
      └─> Cancel: PUT /appointments/admin/{id}/cancel
```

---

## 5. API Integration

### HTTP Client Configuration

#### User API (`src/api.js`)
```javascript
const API = axios.create({
  baseURL: "http://localhost:8000"
});
```

#### Admin API (`src/apiAdmin.js`)
```javascript
const APL = axios.create({
  baseURL: "http://localhost:8000"
});
```

### Authentication & Authorization

#### Request Interceptor (User)
- Attaches `Authorization: Bearer {accessToken}` header
- Token retrieved from localStorage via `getAccessToken()`

#### Request Interceptor (Admin)
- Attaches `Authorization: Bearer {accessToken1}` header
- Token retrieved from localStorage via `getAccessToken1()`

#### Response Interceptor (Both)
- Detects 401 Unauthorized responses
- Automatically calls `/auth/refresh` or `/admin-auth/refresh`
- Updates token in localStorage and retries request
- On failure, clears token and redirects to login

### Core API Endpoints

#### Authentication Endpoints
| Method | Endpoint | Purpose | Request | Response |
|--------|----------|---------|---------|----------|
| POST | `/auth/register` | User registration | `{username, email, password, is_admin}` | Success/error |
| POST | `/auth/login` | User login | `{username, password}` | `{access_token, user}` |
| POST | `/auth/google-login` | Google OAuth | `{token}` | `{access_token, user}` |
| GET | `/auth/me` | Get user info | - | `{user data}` |
| POST | `/auth/refresh` | Refresh token | - | `{accessToken}` |
| POST | `/admin-auth/register` | Admin registration | `{name, email, password, secret_key}` | Success/error |
| POST | `/admin-auth/login` | Admin login | `{email, password}` | `{access_token, admin}` |
| GET | `/admin/me` | Get admin info | - | `{admin data}` |
| POST | `/admin-auth/refresh` | Admin refresh token | - | `{accessToken}` |

#### User Chat Endpoints
| Method | Endpoint | Purpose | Parameters/Body |
|--------|----------|---------|-----------------|
| GET | `/user/sessions` | Get user's chat sessions | - |
| GET | `/user/sessions/{id}` | Get single session with messages | - |
| DELETE | `/user/sessions/{id}` | Delete a session | - |
| POST | `/ask` | Send a question | `{text, session_id, admin_id}` |
| GET | `/public-questions` | Get public questions | - |
| POST | `/regenerate/{id}` | Regenerate response | - |
| PUT | `/user/questions/{id}/ask-admin` | Escalate to human | - |
| GET | `/user/documents/{id}` | Download document | Query params: `admin_id` |
| GET | `/user/prompt` | Get custom prompt | - |
| POST | `/user/prompt` | Save custom prompt | `{prompt}` |
| DELETE | `/user/prompt` | Delete custom prompt | - |

#### Appointment Endpoints (User)
| Method | Endpoint | Purpose | Parameters/Body |
|--------|----------|---------|-----------------|
| GET | `/appointments/my` | Get user's appointments | - |
| GET | `/appointments/slots` | Get available slots | Query: `{date, admin_id}` |
| POST | `/appointments/` | Book appointment | `{admin_id, appointment_date, appointment_time, reason}` |
| PUT | `/appointments/{id}/cancel` | Cancel appointment | - |
| PUT | `/appointments/{id}/reschedule` | Reschedule appointment | `{appointment_date, appointment_time}` |

#### Admin Session Endpoints
| Method | Endpoint | Purpose | Parameters/Body |
|--------|----------|---------|-----------------|
| GET | `/session/` | Get all admin sessions | - |
| GET | `/session/{id}` | Get single session | - |
| POST | `/session/` | Create new session | `{name}` |
| PUT | `/session/{id}` | Update draft | `{draft}` |
| PUT | `/session/{id}/rename` | Rename session | `{name}` |
| DELETE | `/session/{id}` | Delete session | - |
| PUT | `/session/{id}/enable` | Publish to KB | - |
| PUT | `/session/{id}/disable` | Unpublish from KB | - |

#### Admin Processing Endpoints
| Method | Endpoint | Purpose | Parameters/Body |
|--------|----------|---------|-----------------|
| POST | `/admin/process-file` | Process audio/file | FormData: `{file, session_id}` |
| POST | `/session/analyze` | Analyze text issues | `{text}` |
| POST | `/session/refine` | Refine text | `{text}` |

#### Admin Knowledge Base Endpoints
| Method | Endpoint | Purpose | Parameters/Body |
|--------|----------|---------|-----------------|
| GET | `/admin/documents` | Get all documents | - |
| GET | `/admin/documents/{id}` | Get document file | - |
| POST | `/admin/upload` | Upload document | FormData: `{file}` |
| PUT | `/admin/documents/{id}/enable` | Enable embedding | - |
| PUT | `/admin/documents/{id}/disable` | Disable embedding | - |
| DELETE | `/admin/documents/{id}` | Delete document | - |

#### Admin Q&A Endpoints
| Method | Endpoint | Purpose | Parameters/Body |
|--------|----------|---------|-----------------|
| GET | `/admin/questions` | Get all questions | - |
| GET | `/admin/questions/{id}` | Get single question | - |
| PUT | `/admin/questions/{id}/delete-ai` | Remove AI answer | - |
| PUT | `/admin/questions/{id}/human-answer` | Set human answer | `{answer}` |
| PUT | `/questions/{id}/make-public` | Make question public | - |
| PUT | `/questions/{id}/make-private` | Make question private | - |
| DELETE | `/admin/questions/{id}` | Delete question | - |

#### Admin Appointment Endpoints
| Method | Endpoint | Purpose | Parameters/Body |
|--------|----------|---------|-----------------|
| GET | `/appointments/admin/appointments` | Get all appointments | - |
| GET | `/appointments/slots` | Get slots for date | Query: `{date, admin_id}` |
| POST | `/appointments/admin/availability` | Set availability | Query: `{start_time, end_time, slot_duration, repeat_type, days}` |
| DELETE | `/appointments/admin/availability` | Delete availability | Query: `{day or date, confirm}` |
| PUT | `/appointments/admin/{id}/confirm` | Confirm appointment | - |
| PUT | `/appointments/admin/{id}/reschedule` | Reschedule appointment | `{appointment_date, appointment_time}` |
| PUT | `/appointments/admin/{id}/cancel` | Cancel appointment | - |

#### Admin Misc Endpoints
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/admin-auth/admins` | Get list of admins (for dropdown) |

### Error Handling Strategy

- **Form Validation:** Client-side checks before submission
- **Try/Catch Blocks:** Wrapped around all API calls
- **Toast Notifications:** User feedback via `react-hot-toast`
- **Local Error State:** Form pages display error messages
- **Optimistic Updates:** Chat and docs lists update before confirmation
- **Fallback Messages:** Generic "Server error" if API response unclear
- **HTTP 401:** Automatic redirect to login after token refresh fails

---

## 6. Key Features Implemented in Frontend

### User Features

#### 1. Chat Interface
- Create new chat sessions on-the-fly
- Load existing session history
- Browse public questions without logging in
- Multiline message input with Enter-to-send (Shift+Enter for new line)
- Voice input support (browser Speech Recognition API)
- Real-time message display with loading state

#### 2. AI Response Management
- Display AI-generated answers with markdown and code highlighting
- Regenerate responses with POST `/regenerate/{id}`
- View response sources and download documents
- Show thinking indicator during AI response generation

#### 3. Human Escalation
- "Ask Human" button for unsatisfactory answers
- Escalation via PUT `/user/questions/{id}/ask-admin`
- Appointment booking interface for scheduled discussions
- Pending status display for awaiting human responses

#### 4. Admin Desk Selection
- Dropdown to select which admin desk handles the question
- Default to desk 1
- Desk selection persisted during session

#### 5. Custom AI Behavior
- User-defined prompt settings at `/userPromptSettings`
- Customize AI assistant behavior per user
- Save, update, or reset to default prompt

#### 6. Appointment System (User)
- View admin availability and book time slots
- Select date and available time slots
- Add optional reason/notes
- Cancel or reschedule existing appointments
- Appointment status badges (pending, confirmed, cancelled)

#### 7. Session Management
- Chat history sidebar with collapsible sections
- Public/private chat separation
- Delete chat sessions
- Search and filter chats (structure in place)

### Admin Features

#### 1. Content Authoring
- Create and manage sessions (documents/knowledge)
- Draft text editor with auto-save (manual save button)
- Session renaming and deletion

#### 2. Multi-Modal Input
- Type text directly into editor
- Record audio using microphone
- Upload files (PDF, MP3, WAV, TXT)
- Playback recorded audio before upload

#### 3. Text Processing
- **Analyze:** Detect language issues (bad words, grammar)
- **Refine:** Automatically improve text quality
- Real-time highlighting of detected issues
- Upload progress tracking with percentage display

#### 4. Knowledge Base Publishing
- Save refined content to knowledge base
- Enable/disable documents for system use
- Publish or unpublish sessions to KB

#### 5. Knowledge Base Management
- Upload documents with drag-and-drop support
- Preview documents in modal
- Track upload progress
- Enable/disable document embedding
- Delete documents
- Search and filter documents by name

#### 6. Question Moderation
- View all user questions with filtering
- Filter by status: pending, AI-answered, human-answered
- Filter by visibility: public questions
- View full question details including AI and human answers
- Delete AI-generated answers
- Edit human answers
- Toggle questions between public and private
- Delete questions entirely

#### 7. Appointment Management
- Set availability with flexible time ranges
- Define slot durations (15, 30, 60 min, or custom)
- Recurring availability (daily, weekdays, or custom days)
- View available slots for any date
- Delete availability by day or specific date
- Confirm pending appointments (check for conflicts)
- Reschedule appointments to different time
- Cancel appointments

#### 8. Admin Profile
- View admin registration date and contact info
- Display admin ID and name

### System Features

#### 1. Authentication
- User registration with email, username, password
- Admin registration with secret key requirement
- Google OAuth login for users
- JWT token-based authorization
- Automatic token refresh on expiry
- Session persistence on page reload

#### 2. Role-Based Access Control
- `RoleRoute` component protects user routes
- Separate admin routes protected by admin token
- Redirect to appropriate login page if not authenticated

#### 3. UI/UX Enhancements
- Responsive design with Tailwind CSS
- Loading states with spinner animations
- Toast notifications for success/error/info
- Smooth transitions and hover effects
- Mobile-friendly layouts
- Markdown rendering with syntax highlighting
- Chat message editing and deletion UI

#### 4. Data Persistence
- Token storage in localStorage
- Chat session history loaded from backend
- User and admin state cached in zustand
- Optimistic UI updates for better UX

---

## 7. UI Components Breakdown

### Home Component Library

#### Sidebar Component
```
Purpose: Display and manage chat history
Features:
  - Collapsible drawer (toggle icon)
  - Two sections: Public Chats, My Chats
  - New Chat button
  - Delete button on hover (trash icon)
  - Active chat highlighting
  - Truncated chat titles
```

#### Header Component
```
Purpose: Top navigation and user controls
Features:
  - Desk/Admin selector dropdown
  - "Prompt Settings" button → /userPromptSettings
  - "Book Appointment" button → /appointmentUser
  - User profile avatar with dropdown
    - Daily limit display
    - View Profile link → /profile
    - Logout button
  - Settings button (emoji icon)
```

#### ChatArea Component
```
Purpose: Display conversation and AI responses
Features:
  - User messages (right-aligned, light background)
    - Copy button on hover
    - Edit button on hover
    - Editable text mode with Save/Cancel
  - Assistant messages (left-aligned)
    - Markdown rendering with code highlighting
    - Loading state with thinking animation
  - Action buttons for messages
    - Thumbs up/down (like/dislike)
    - Regenerate (arrow icon)
    - More options (ellipsis)
  - AI/Human answer sections
    - Clear labels
    - Status badges (pending, answered, etc.)
  - CTA buttons below responses
    - Ask Human button
    - Book Appointment button
    - Download Document button (if applicable)
  - Auto-scroll to latest message
```

#### ChatInput Component
```
Purpose: Message composition and sending
Features:
  - Textarea with auto-expanding height
  - + button for new chat
  - 🎤 button for voice input
    - Toggles between recording and stopped
    - Displays waveform animation when recording
  - Send button (arrow icon) when text present
  - Voice recognition with transcript appending
  - Enter to send, Shift+Enter for new line
  - Disabled state for public question view
```

### User Feature Components

#### UserPromptSettings Component
```
Purpose: Custom AI behavior configuration
Features:
  - Back button
  - Textarea for prompt editing
  - Save Prompt button (with loading state)
  - Reset to Default button
  - Feedback messages (success/error)
```

#### AppointmentUser Component
```
Purpose: Appointment booking interface
Features:
  - Back button
  - Admin/Desk selector dropdown
  - Date input (min = today)
  - Slot selector (populated after date selection)
  - Reason textarea (optional)
  - Book button (disabled if no slots)
  - Existing appointments list
    - Status badges (colored)
    - Appointment details
    - Cancel button
    - Reschedule button (for pending only)
```

### Admin Component Library

#### AdminSidebar Component
```
Purpose: Admin session management
Features:
  - Toggle open/close
  - Search input
  - New Session button
  - Session list with:
    - Click to activate
    - Active session highlighting
    - Menu button (⋮) for Rename/Delete
    - Inline edit mode for renaming
  - Main Page button at bottom
```

#### AdminHeader Component
```
Purpose: Admin navigation
Features:
  - "Admin Panel" title
  - Navigation links
    - 📩 Q/A Requests → /QaDashboard
    - 📚 Knowledgebase → /Knowledgebase
    - 📅 Appointments → /appointmentAdmin
  - Profile avatar with dropdown
    - Admin name and email
    - View Profile link
    - Logout button
  - Settings button (emoji icon)
```

#### AdminMain Component
```
Purpose: Content authoring and processing
Features:
  - Loaded/Saving/Saved status indicator
  - Draft textarea
    - Highlights bad words in red
    - Auto-saves on change
  - Manual Save button
  - Control panel with:
    - Timer for recording duration
    - File name display
    - Audio player for recordings
  - Action buttons:
    - 📁 Select File button
    - 🎤 Record/Pause button (toggles, red when recording)
    - Stop button
    - Upload button (processes file/recording)
  - Analysis buttons:
    - Analyze (detects issues)
    - Refine (improves text)
  - Publishing buttons:
    - Save to KnowledgeBase (green)
    - Disable Session (red, if enabled)
```

#### AdminSidebar (Knowledge Base)
```
Purpose: Document management
Features:
  - Back button
  - Title with icon
  - Search input
  - Document list with:
    - File name
    - Status badges (Uploading, Uploaded, Embedded, Failed)
    - Progress bar during upload
  - Action buttons per document:
    - Preview button (eye icon)
    - Retry button (if failed)
    - Save button (if not embedded)
    - Disable button (if embedded)
    - Delete button
  - + button to upload documents (fixed bottom-right)
  - Preview modal with iframe
```

#### QaDashboard Component
```
Purpose: Question moderation
Features:
  - Back button
  - Filter dropdown (All, Pending, AI answered, Human answered, Public)
  - Left panel: Question list (3-col on mobile, 2-col on desktop)
    - Clickable question cards
    - Shows question preview and status
  - Right panel: Question details
    - Question text
    - AI answer (markdown)
    - Human answer (if exists)
    - Status display
  - Action buttons:
    - Delete AI Answer
    - Edit Human Answer (opens textarea mode)
    - Make Public/Private toggle
    - Delete Question
```

#### AppointmentAdmin Component
```
Purpose: Admin appointment workflow
Features:
  - AVAILABILITY SECTION
    - Start/End time inputs
    - Duration selector (15, 30, 60 min, custom)
    - Repeat type selector (Daily, Weekdays, Custom)
    - Day selector (if custom repeat)
    - Save button
  - VIEW SLOTS SECTION
    - Date input
    - Available slots display (colored badges)
  - DELETE AVAILABILITY SECTION (red)
    - Day selector
    - Date input
    - Delete button
  - APPOINTMENTS LIST
    - Card per appointment
    - Appointment date/time
    - Reason display
    - Status badge
    - Confirm button (if pending, disabled if conflict)
    - Reschedule button
    - Cancel button
```

---

## 8. State Management

### Global State (Zustand)

#### `useAuthStore` (User)
```javascript
{
  user: null | {
    id, username, email, picture,
    auth_provider, google_id, is_admin
  },
  loading: boolean,
  
  initAuth: async () => void,           // Restore from token
  login: (data: {accessToken, user}) => void,
  logout: () => void
}
```

#### `useAuthStore1` (Admin)
```javascript
{
  admin: null | {
    id, name, email, picture, created_at
  },
  loading1: boolean,
  
  initAuth: async () => void,           // Restore from token
  login: (data: {accessToken1, admin}) => void,
  logout: () => void
}
```

### Component State

#### Home Component
```javascript
// Chat management
chats: Array<{id, title, messages, created_at}>
publicChats: Array<{id, question, answer, ...}>
activeChatId: string | null
currentPublicQuestion: object | null
input: string
isLoadingChat: boolean

// User data
user: object
admins: Array<{id, name, email}>
deskId: number

// UI
sidebarOpen: boolean
showLoginPopup: boolean
```

#### ChatArea Component
```javascript
openIndex: number | null           // Which message's menu is open
editingIndex: number | null        // Which message is being edited
editedText: string
copiedIndex: number | null         // Flash "copied" indicator
```

#### ChatInput Component
```javascript
isListening: boolean               // Voice recognition active
```

#### UserPromptSettings Component
```javascript
prompt: string
loading: boolean
saving: boolean
message: string                    // Feedback message
```

#### AppointmentUser Component
```javascript
appointments: Array<appointment>
date: string
time: string
slots: Array<{time, available}>
reason: string
loading: boolean

selectedAdmin: object | null
openDropdown: boolean
deskId: number
admins: Array<{id, name, email}>
```

#### AdminDashboard Component
```javascript
sessions: Array<{id, name}>
activeSession: object | null
```

#### AdminMain Component
```javascript
draftText: string
badWords: Array<{word}>

saving: boolean
saved: boolean
enable: boolean

refining: boolean
analysing: boolean
loading: boolean
disabling: boolean

// Audio recording
recording: boolean
duration: number                   // Seconds
file: File | null
audioURL: string

// File operations
preprocessing: boolean
storing: boolean
```

#### KnowledgeBase Component
```javascript
docs: Array<{id, backendId, fileName, enable, saved, error, progress, isUploading}>
filteredDocs: Array<document>
search: string
previewUrl: string
```

#### QaDashboard Component
```javascript
questions: Array<{id, question, status, is_public, ...}>
filtered: Array<question>
searchTag: string

activeQ: object | null
mode: 'view' | 'reply'
humanReply: string
```

#### AppointmentAdmin Component
```javascript
appointments: Array<appointment>
slots: Array<{time, available}>
viewDate: string

// Availability
startTime: string
endTime: string
repeatType: 'daily' | 'weekdays' | 'custom'
selectedDays: Array<string>
slotDuration: number
isCustom: boolean
customDuration: string

// Deletion
deleteDay: string
deleteDate: string

// Reschedule
activeRescheduleId: number | null
rescheduleDate: string
rescheduleTime: string
```

### localStorage

| Key | Content |
|-----|---------|
| `accessToken` | User JWT token |
| `accessToken1` | Admin JWT token |

---

## 9. Error Handling & Validation

### Form Validation

#### User Registration (`SignUp`)
- ✓ Username required
- ✓ Email required
- ✓ Password required
- ✗ Email format validation (backend responsibility)
- ✗ Password strength (backend responsibility)

#### User Login (`Login`)
- ✓ Username required
- ✓ Password required

#### Admin Registration (`AdminSignup`)
- ✓ Name required
- ✓ Email required
- ✓ Password required
- ✓ Secret key required
- Display error message with backend details

#### Appointment Booking (`AppointmentUser`)
- ✓ Admin/desk selected
- ✓ Date selected
- ✓ Time selected
- ✓ Time format validation (HH:MM)
- ✗ Slot duration divides time range evenly (backend check)

#### Admin Availability (`AppointmentAdmin`)
- ✓ Start time filled
- ✓ End time filled
- ✓ Slot duration valid (>0)
- ✓ End time > start time
- ✓ Custom days selected if repeat=custom
- ✓ Slot duration divides time range evenly
- ✗ No time overlaps (backend check)

#### Prompt Settings (`UserPromptSettings`)
- ✓ Prompt not empty

### API Error Handling

#### Try/Catch Pattern
```javascript
try {
  const res = await API.post(endpoint, payload);
  // Success handling
} catch (err) {
  const errorMsg = err?.response?.data?.detail 
    || err?.response?.data?.message 
    || "Server error";
  toast.error(errorMsg);
  // Fallback UI state
}
```

#### HTTP 401 Handling (Interceptors)
1. Detect 401 response
2. Check if not already retrying
3. Call `/auth/refresh` or `/admin-auth/refresh`
4. Update token in localStorage
5. Retry original request with new token
6. On refresh failure: clear token → redirect to login

#### Specific Error Scenarios

| Scenario | Handling |
|----------|----------|
| Invalid login credentials | Display error message |
| Network error | Generic "Server error" |
| Missing required fields | Form validation prevents submit |
| File too large | Skip file (10MB limit in KB) |
| Invalid file type | Skip file (only pdf, doc, docx, txt) |
| Appointment slot conflict | Display "Time overlaps" message |
| Upload in progress | Disable buttons |
| Session not created | Alert to create/select session |

### Loading States

#### UI Feedback
| Component | States |
|-----------|--------|
| Login Form | `loading` - button disabled, "Signing in..." text |
| Chat Input | `disabled` when public question view |
| Chat Message | `status: "loading"` shows thinking animation |
| Upload Button | `disabled` during `preprocessing` |
| Save Button | `disabled` during `saving` |
| Analyze Button | `disabled` during `analysing` |
| Refine Button | `disabled` during `refining` |
| Chat Area | `isLoadingChat` shows spinner |

### Optimistic Updates

#### Chat Messages
- User message added immediately
- Loading assistant message added
- Replaced with actual response or error

#### Document List
- Deleted document removed from UI immediately
- Rolled back if delete fails

#### Session List
- New session added immediately
- Session renamed/deleted immediately

---

## 10. Special or Unique Features

### 1. Real-Time Audio Recording
- Browser Web Audio API for recording
- MediaRecorder API with pause/resume
- Visual waveform animation during recording
- Timer display for recording duration
- Playback before submission

### 2. Multi-Modal Content Processing
- **Text:** Direct draft editing
- **Audio:** Record or upload WAV/MP3
- **Documents:** Upload PDF, DOC, DOCX, TXT
- **File Processing:** Backend extracts text and detects issues
- **Highlighting:** Visual highlighting of detected problems in draft

### 3. Markdown Rendering with Syntax Highlighting
- `react-markdown` for markdown parsing
- `remark-gfm` for GitHub-flavored features (tables, strikethrough)
- `rehype-highlight` for code block syntax highlighting
- Custom component styling for headings, lists, blockquotes, code

### 4. Role-Based UI & Access Control
- `RoleRoute` component wraps protected routes
- Redirect to `/login` if user not authenticated
- Redirect to `/adminLogin` if admin not authenticated
- Different UI for admin vs user dashboards

### 5. Dual Authentication System
- Separate user and admin auth stores
- Separate auth interceptors for each
- Independent token refresh mechanisms
- Logout doesn't affect other role

### 6. Chat Session Architecture
- Chat ID generated client-side (UUID)
- Session created on backend only on first message
- Public questions viewable without login
- Session switching without losing draft

### 7. Admin Appointment Conflict Prevention
- Check if slot already confirmed
- Disable "Confirm" button if conflict detected
- Visual indicator (disabled/grayed out state)

### 8. Drag-and-Drop File Upload
- Drag files onto knowledge base area
- Drop triggers upload
- Same handling as file input

### 9. Auto-Saving with Manual Override
- Draft auto-saves on every keystroke (PUT `/session/{id}`)
- Manual "Save" button for explicit confirmation
- Status indicator: "Loading...", "Saved", "Unsaved"

### 10. Knowledge Base Progress Tracking
- Upload progress bar with percentage
- OnUploadProgress hook from axios
- Visual feedback: uploading → uploaded → embedded

### 11. Public/Private Question Toggle
- Admin can make AI-answered questions public
- Public questions appear in user sidebar
- Public question view disables user input (read-only)
- Switching to private removes from public view

### 12. Voice Input Support
- Speech Recognition API integration
- Language setting (en-IN default, adjustable)
- Continuous transcription with interim results
- Visual waveform animation when recording
- Toggle between mic and send button

### 13. Admin Desk Selection Dropdown
- Persists across chat session
- Determines which admin receives questions
- Dropdown in header with admin names/emails
- Clear button to reset to default desk 1

### 14. Appointment Slot Duration Flexibility
- Preset durations: 15, 30, 60 minutes
- Custom duration input (5-minute increments)
- Backend validates duration divides time range exactly
- Slots generated dynamically from availability

### 15. Message Edit & Regenerate
- Edit user message to re-send with different text
- Deletes all subsequent messages
- Regenerate AI response without re-entering user message
- Copy message text to clipboard with visual feedback

---

## Summary

The Digital Helpdesk frontend is a comprehensive React application leveraging modern tooling (Vite, Tailwind, Zustand) to deliver a dual-mode interface for users and administrators. The user-facing chat interface provides AI-powered question answering with human escalation and appointment scheduling, while the admin panel offers sophisticated content authoring tools with multi-modal input, text processing, and appointment management. The implementation prioritizes security through JWT authentication with automatic token refresh, role-based access control, and comprehensive error handling. The architecture supports scalability with optimistic UI updates, efficient state management, and clean separation of concerns across components and pages.

**Key Statistics:**
- **11 Page Components** (user, admin, auth, profile)
- **4 Feature Components** (chat UI, sidebar, appointments, admin editor)
- **1 Protection Component** (RoleRoute)
- **2 Auth Stores** (user, admin)
- **25+ API Endpoints** integrated
- **Responsive Design** with Tailwind CSS
- **Markdown + Code Highlighting** for chat responses
- **Audio Recording + File Upload** support

