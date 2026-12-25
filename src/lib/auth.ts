import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { nextCookies } from "better-auth/next-js";
import { organization, twoFactor } from "better-auth/plugins";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import {
  ac,
  adminBranchRole,
  ownerRole,
  parentRole,
  studentRole,
  tutorRole,
} from "@/lib/permissions";

const env = getEnv();

export const auth = betterAuth({
  appName: "BimbelKids OS",
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
      organization: schema.organization,
      member: schema.member,
      invitation: schema.invitation,
      twoFactor: schema.twoFactor,
    },
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: env.NODE_ENV === "production",
    async sendResetPassword({ user, url }) {
      logger.info({ userId: user.id, url }, "Dispatch password reset email");
    },
  },
  plugins: [
    organization({
      ac,
      roles: {
        owner: ownerRole,
        admin_branch: adminBranchRole,
        tutor: tutorRole,
        parent: parentRole,
        student: studentRole,
      },
      invitationExpiresIn: 60 * 60 * 72,
      async sendInvitationEmail(data) {
        logger.info(
          { orgId: data.organization.id, email: data.email, role: data.role },
          "Dispatch staff invitation email"
        );
      },
    }),
    twoFactor({
      issuer: "BimbelKids OS",
    }),
    // nextCookies() MUST be the last plugin in Next.js App Router
    nextCookies(),
  ],
});
