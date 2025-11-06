# Custom Form Builder - Complete Implementation Prompt

## Overview

Yeh ek React-based drag-and-drop form builder package hai jo abhi basic features ke saath incomplete hai. Aapko is package ko completely implement karna hai with all missing enterprise features.

## Current State Analysis

### ✅ Already Implemented Features:

1. Basic drag-and-drop functionality using @dnd-kit
2. Form elements: heading, paragraph, table, text, number, select, checkbox
3. Properties panel for element configuration
4. Preview mode
5. Undo/Redo functionality
6. JSON schema export
7. LocalStorage persistence

### ❌ Missing Critical Features (REQUIREMENTS_ANALYSIS.md se):

1. **Module Reference Selection** - Form create karte waqt module select karne ka dialog
2. **Database Fields Loading** - Selected module ke database fields ko right panel mein show karna
3. **Missing Field Types** - Date field, Radio Button, Multiline Text Box
4. **Form Saving with Unique Number** - System-generated unique number ke saath form save karna
5. **Workflow Approval System** - Form ko approval workflow se guzarna
6. **Form Linking** - Approved forms ko other modules (Facility Type Master, Custom Type, Vendor Type) se link karna
7. **Data Binding** - Linked records se data fetch aur fill karna
8. **Record Saving** - Completed form data ko database mein save karna
9. **Right Side Panel** - Module database fields ke liye right-side panel

## Implementation Requirements

### Phase 1: Core Architecture & Module Integration

#### 1.1 Module Selection Dialog

- Form builder open hote hi ek modal/dialog show karo
- User ko module select karne do (dropdown ya list se)
- Modules list: Facility Type Master, Custom Type, Vendor Type, etc.
- Module select hone ke baad dialog close ho aur form builder start ho

**Implementation:**

```typescript
// src/components/ModuleSelectionDialog.tsx
interface ModuleSelectionDialogProps {
  onModuleSelect: (moduleId: string, moduleName: string) => void;
  modules: Array<{ id: string; name: string }>;
}
```

#### 1.2 Database Fields API Integration

- Selected module ke liye API call karo to fetch database fields
- Fields ko structure karo: `{ fieldName: string, fieldType: string, isRequired: boolean, defaultValue?: any }`
- Mock API function banao agar real API nahi hai

**Implementation:**

```typescript
// src/services/moduleService.ts
export interface DatabaseField {
  id: string;
  name: string;
  type: "string" | "number" | "date" | "boolean" | "select";
  required: boolean;
  defaultValue?: any;
  options?: Array<{ label: string; value: string }>;
}

export async function fetchModuleFields(
  moduleId: string
): Promise<DatabaseField[]>;
```

#### 1.3 Right Side Panel for Module Fields

- Left side: Custom Form Fields (existing Sidebar)
- Right side: Database Fields from selected module (NEW)
- Database fields ko draggable banao taake unhe canvas mein drop kar sake
- Field drop karte hi automatically form element create ho

**Implementation:**

```typescript
// src/components/DatabaseFieldsPanel.tsx
interface DatabaseFieldsPanelProps {
  fields: DatabaseField[];
  moduleName: string;
  onFieldDrop: (field: DatabaseField) => void;
}
```

### Phase 2: Missing Field Types

#### 2.1 Date Field

- Date picker component add karo
- Config: label, placeholder, required, minDate, maxDate, dateFormat
- Preview mein date picker show karo

**Implementation:**

- `useFormBuilder.ts` mein `BuilderElementType` mein `'date'` add karo
- `FormElementConfigMap` mein date config add karo
- `Sidebar.tsx` mein date field add karo
- `Canvas.tsx` aur `Preview.tsx` mein date field render karo

#### 2.2 Radio Button

- Radio button group component
- Config: label, options (array), required, defaultSelected
- Multiple options ke saath radio group

**Implementation:**

- `BuilderElementType` mein `'radio'` add karo
- Config similar to select but with radio behavior
- Preview mein radio buttons render karo

#### 2.3 Multiline Text Box

- Textarea component
- Config: label, placeholder, required, rows, maxLength
- Existing 'text' field ko single-line rakho, new 'textarea' field add karo

**Implementation:**

- `BuilderElementType` mein `'textarea'` add karo
- Textarea config with rows property

### Phase 3: Form Management & Persistence

#### 3.1 Form Saving with Unique Number

- Form save karte waqt unique system-generated number generate karo
- Format: `FORM-YYYYMMDD-XXXXX` (example: FORM-20241215-00001)
- Form metadata store karo: formId, formNumber, moduleId, moduleName, createdAt, updatedAt, status

**Implementation:**

```typescript
// src/services/formService.ts
export interface FormMetadata {
  id: string;
  formNumber: string;
  moduleId: string;
  moduleName: string;
  schema: AnyFormElement[];
  status: "draft" | "pending_approval" | "approved" | "rejected";
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export async function saveForm(
  metadata: Omit<FormMetadata, "id" | "formNumber" | "createdAt" | "updatedAt">
): Promise<FormMetadata>;
export function generateFormNumber(): string;
```

#### 3.2 Form Status Management

- Form statuses: draft, pending_approval, approved, rejected
- Status indicators UI mein show karo
- Approved forms hi active ho sakte hain

**Implementation:**

- FormBuilder component mein status badge add karo
- Save button ko "Save as Draft" aur "Submit for Approval" options do

### Phase 4: Workflow Approval System

#### 4.1 Approval Workflow Integration

- Form submit karte hi workflow approval process start karo
- Mock approval API banao
- Approval status track karo

**Implementation:**

```typescript
// src/services/workflowService.ts
export interface ApprovalRequest {
  formId: string;
  formNumber: string;
  submittedBy: string;
  submittedAt: string;
  status: "pending" | "approved" | "rejected";
  comments?: string;
}

export async function submitForApproval(
  formId: string
): Promise<ApprovalRequest>;
export async function approveForm(
  formId: string,
  approverId: string
): Promise<void>;
export async function rejectForm(
  formId: string,
  approverId: string,
  reason: string
): Promise<void>;
```

#### 4.2 Approval UI

- Form list mein approval status show karo
- Pending approval forms ko highlight karo
- Approval/rejection actions (admin ke liye)

### Phase 5: Form Linking & Data Binding

#### 5.1 Form Linking with Other Modules

- Approved forms ko other module records se link karne ka functionality
- Example: Facility Type Master record mein custom form link karna
- Link management UI

**Implementation:**

```typescript
// src/services/linkingService.ts
export interface FormLink {
  id: string;
  formId: string;
  formNumber: string;
  linkedModuleType: string;
  linkedRecordId: string;
  linkedAt: string;
}

export async function linkFormToRecord(
  formId: string,
  moduleType: string,
  recordId: string
): Promise<FormLink>;
export async function getLinkedForms(
  moduleType: string,
  recordId: string
): Promise<FormLink[]>;
```

#### 5.2 Data Binding & Fetching

- Linked form se data fetch karna
- Form fields ko database values se auto-fill karna
- Data mapping between form fields aur database fields

**Implementation:**

```typescript
// src/services/dataBindingService.ts
export async function fetchFormData(
  formId: string,
  recordId: string
): Promise<Record<string, any>>;
export async function saveFormData(
  formId: string,
  recordId: string,
  data: Record<string, any>
): Promise<void>;
```

#### 5.3 Record Saving

- Form submit karte waqt data ko database mein save karna
- Validation before save
- Success/error handling

**Implementation:**

- Preview component mein submit handler add karo
- Form data ko structure karo according to schema
- API call to save data

### Phase 6: UI/UX Improvements

#### 6.1 Layout Updates

- Three-column layout: Left (Custom Fields), Center (Canvas), Right (Module Fields + Properties)
- Responsive design maintain karo
- Mobile view optimize karo

#### 6.2 Form List View

- Saved forms ki list show karo
- Filter by status, module, date
- Edit, Delete, Duplicate actions

**Implementation:**

```typescript
// src/components/FormList.tsx
interface FormListProps {
  forms: FormMetadata[];
  onEdit: (formId: string) => void;
  onDelete: (formId: string) => void;
  onDuplicate: (formId: string) => void;
}
```

#### 6.3 Enhanced Properties Panel

- Module field properties ko handle karo
- Field binding options (database field se bind karna)
- Validation rules UI

## File Structure to Create/Modify

### New Files to Create:

1. `src/components/ModuleSelectionDialog.tsx` - Module selection modal
2. `src/components/DatabaseFieldsPanel.tsx` - Right panel for database fields
3. `src/components/FormList.tsx` - Form management list
4. `src/services/moduleService.ts` - Module & field fetching
5. `src/services/formService.ts` - Form CRUD operations
6. `src/services/workflowService.ts` - Approval workflow
7. `src/services/linkingService.ts` - Form linking
8. `src/services/dataBindingService.ts` - Data binding
9. `src/types/module.types.ts` - Module-related types
10. `src/types/form.types.ts` - Form metadata types
11. `src/utils/formNumberGenerator.ts` - Unique form number generation

### Files to Modify:

1. `src/hooks/useFormBuilder.ts` - Add date, radio, textarea types
2. `src/components/Sidebar.tsx` - Add new field types
3. `src/components/Canvas.tsx` - Render new field types
4. `src/components/Preview.tsx` - Preview new field types
5. `src/components/PropertiesPanel.tsx` - Properties for new fields
6. `src/FormBuilder.tsx` - Module selection, right panel, form saving
7. `package.json` - Add any new dependencies if needed

## Implementation Steps (Order of Execution)

1. **Step 1**: Module selection dialog implement karo
2. **Step 2**: Database fields API service banao (mock data se start karo)
3. **Step 3**: Right-side database fields panel add karo
4. **Step 4**: Missing field types (date, radio, textarea) add karo
5. **Step 5**: Form saving with unique number implement karo
6. **Step 6**: Form status management add karo
7. **Step 7**: Workflow approval system implement karo
8. **Step 8**: Form linking functionality add karo
9. **Step 9**: Data binding aur record saving implement karo
10. **Step 10**: UI polish aur testing

## Technical Requirements

### Dependencies (Check if needed):

- Date picker library: `react-datepicker` ya `@mui/x-date-pickers`
- Form validation: Already have `react-hook-form`
- API client: `axios` ya `fetch` (native)

### TypeScript:

- All new code must be fully typed
- Interfaces aur types properly define karo
- No `any` types unless absolutely necessary

### Styling:

- Tailwind CSS use karo (already configured)
- Responsive design maintain karo
- Dark theme support (if needed)

### Testing Considerations:

- Mock API functions banao for development
- Error handling implement karo
- Loading states add karo
- Success/error notifications add karo

## Important Notes

1. **Backward Compatibility**: Existing functionality ko break mat karo
2. **Progressive Enhancement**: Features ko step-by-step add karo
3. **Error Handling**: All API calls mein proper error handling
4. **Loading States**: Async operations ke liye loading indicators
5. **Validation**: Form validation before save/submit
6. **Accessibility**: ARIA labels aur keyboard navigation
7. **Performance**: Large forms ke liye optimization

## Expected Final Result

After implementation, package should have:

- ✅ Module selection on form creation
- ✅ Database fields panel on right side
- ✅ All required field types (text, textarea, number, date, select, radio, checkbox, table, heading, paragraph)
- ✅ Form saving with unique numbers
- ✅ Workflow approval system
- ✅ Form linking with other modules
- ✅ Data binding and record saving
- ✅ Complete form management (list, edit, delete, duplicate)
- ✅ Professional UI/UX

## Start Implementation

Ab aap implementation start kar sakte ho. Pehle module selection dialog se shuru karo, phir step-by-step sab features add karte jao. Har step complete hone ke baad test karo ke sab kuch sahi se kaam kar raha hai.

**Priority Order:**

1. Module Selection + Database Fields Panel (CRITICAL)
2. Missing Field Types (HIGH)
3. Form Saving with Unique Number (CRITICAL)
4. Workflow Approval (CRITICAL)
5. Form Linking (HIGH)
6. Data Binding (HIGH)
7. UI Polish (MEDIUM)

Good luck! 🚀
