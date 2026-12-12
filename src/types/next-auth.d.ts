import NextAuth from 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      isAdmin?: boolean;
    };
    azureAccessToken?: string;
  }

  interface User extends DefaultUser {
    roles?: string[];
  }

  interface User {
    isAdmin?: boolean;
    preferred_username: string | null;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    isAdmin?: boolean;
    roles?: string[];
    azureAccessToken?: string;
  }
}
