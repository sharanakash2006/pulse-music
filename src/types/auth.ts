export type UserRole = 'owner' | 'user';
export type UserPlan = 'premium';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  plan?: UserPlan;
  avatarColor: string;
  createdAt: number;
}
