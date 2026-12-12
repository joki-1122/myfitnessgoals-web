import { type NextAuthOptions } from 'next-auth';
import AzureADProvider from 'next-auth/providers/azure-ad';

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    AzureADProvider({
      clientId: process.env.AZURE_AD_CLIENT_ID!,
      clientSecret: process.env.AZURE_AD_CLIENT_SECRET!,
      tenantId: process.env.AZURE_AD_TENANT_ID!,
      authorization: { params: { prompt: 'select_account' } },
    }),
  ],
  callbacks: {
    async jwt({ token, user, account, profile }) {
      if (profile) {
        // Extract preferred_username from OAuthProfile
        token.email = profile.email || (profile as any).preferred_username;
        token.roles = (profile as any).roles || [];
      }

      if (account?.id_token) {
        token.azureAccessToken = account.id_token;
      } else if (account?.access_token) {
        token.azureAccessToken = account.access_token;
      }

      // Admin check
      if (token.roles?.includes('admin') || token.email?.endsWith('@example.com')) {
        token.isAdmin = true;
      }

      return token;
    },

    async session({ session, token }) {
      session.user.email = token.email as string | null | undefined;
      session.user.isAdmin = token.isAdmin ?? false;
      session.azureAccessToken = token.azureAccessToken;
      return session;
    },
  },
  pages: {
    signIn: '/admin/login',
    error: '/admin/error',
  },
  debug: process.env.NODE_ENV === 'development',
};
