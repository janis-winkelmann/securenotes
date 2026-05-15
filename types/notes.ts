export interface EncryptedField {
  encrypted: string;
  iv: string;
}

export interface Note {
  id: string;
  encrypted_title: EncryptedField;
  encrypted_content: EncryptedField;
  folder_id: string | null;
  created_at: string;
  updated_at: string;
  user_id: string;
}

export interface Folder {
  id: string;
  encrypted_title: EncryptedField;
  created_at: string;
  user_id: string;
}

export interface EncryptedNote {
  id: string;
  encrypted_title: EncryptedField;
  encrypted_content: EncryptedField;
  folder_id: string | null;
  created_at: string;
  updated_at: string;
  user_id: string;
  account_id: string;
  color?: string;
  icon?: string;
  order: number;
}

export interface EncryptedFolder {
  id: string;
  encrypted_title: EncryptedField;
  parent_id: string | null;
  created_at: string;
  updated_at: string;
  account_id: string;
  color?: string;
  icon?: string;
  order: number;
}
