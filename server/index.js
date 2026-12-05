
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 4000;

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_PUBLISHABLE_KEY
);

const supabaseAdmin = process.env.SUPABASE_SERVICE_ROLE_KEY
  ? createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    )
  : null;

app.use(cors());
app.use(express.json());

async function authenticateUser(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    const token = authHeader.split(' ')[1];
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data.user) {
      return res.status(401).json({
        success: false,
        message: 'Your login session is invalid or expired.',
      });
    }

    req.user = data.user;
    next();
  } catch (error) {
    console.error('Authentication error:', error.message);

    return res.status(401).json({
      success: false,
      message: 'Unable to verify your login session.',
    });
  }
}

app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to Orbit API 🚀',
    status: 'Backend is running successfully',
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Orbit backend is healthy',
    databaseConfigured: Boolean(
      process.env.SUPABASE_URL &&
      process.env.SUPABASE_PUBLISHABLE_KEY
    ),
    invitationConfigured: Boolean(supabaseAdmin),
  });
});

app.get('/api/db-test', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('orbit_connection_test')
      .select('*')
      .limit(5);

    if (error) throw error;

    return res.json({
      success: true,
      message: 'Orbit is connected to Supabase!',
      records: data,
    });
  } catch (error) {
    console.error('Database error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Database connection test failed.',
    });
  }
});

// Save or update the authenticated user's profile name
app.post('/api/profile', authenticateUser, async (req, res) => {
  try {
    if (!supabaseAdmin) {
      return res.status(500).json({
        success: false,
        message: 'Profile service is not configured.',
      });
    }

    const fullName = req.body?.fullName?.trim();

    if (typeof fullName !== 'string' || fullName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your full name.',
      });
    }

    const user = req.user;

    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .upsert(
        {
          id: user.id,
          full_name: fullName,
        },
        {
          onConflict: 'id',
        }
      );

    if (profileError) throw profileError;

    const { error: metadataError } =
      await supabaseAdmin.auth.admin.updateUserById(user.id, {
        user_metadata: {
          ...user.user_metadata,
          full_name: fullName,
          name: fullName,
        },
      });

    if (metadataError) throw metadataError;

    return res.status(200).json({
      success: true,
      message: 'Your profile name has been saved.',
      fullName,
    });
  } catch (error) {
    console.error('Profile save error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to save your name. Please try again.',
    });
  }
});

// Send workspace invitation
app.post('/api/invitations', authenticateUser, async (req, res) => {
  let invitationRecordId = null;

  try {
    if (!supabaseAdmin) {
      return res.status(500).json({
        success: false,
        message: 'Invitation service is not configured.',
      });
    }

    const user = req.user;
    const { email, workspaceId } = req.body;

    if (
      typeof email !== 'string' ||
      typeof workspaceId !== 'string' ||
      !email.trim() ||
      !workspaceId.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Valid email and workspace ID are required.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedWorkspaceId = workspaceId.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    if (normalizedEmail === user.email?.trim().toLowerCase()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot invite yourself.',
      });
    }

    const { data: membership, error: membershipError } =
      await supabaseAdmin
        .from('workspace_members')
        .select('role')
        .eq('workspace_id', normalizedWorkspaceId)
        .eq('user_id', user.id)
        .maybeSingle();

    if (membershipError) throw membershipError;

    if (!membership || membership.role !== 'owner') {
      return res.status(403).json({
        success: false,
        message: 'Only the workspace owner can invite members.',
      });
    }

    let alreadyRegistered = null;
    let page = 1;

    while (!alreadyRegistered) {
      const { data: usersData, error: usersError } =
        await supabaseAdmin.auth.admin.listUsers({
          page,
          perPage: 1000,
        });

      if (usersError) throw usersError;

      const users = usersData?.users || [];

      alreadyRegistered = users.find(
        (account) =>
          account.email?.trim().toLowerCase() === normalizedEmail
      );

      if (alreadyRegistered || users.length < 1000) break;

      page++;
    }

    if (alreadyRegistered) {
      const { data: existingMembership, error: existingMembershipError } =
        await supabaseAdmin
          .from('workspace_members')
          .select('user_id')
          .eq('workspace_id', normalizedWorkspaceId)
          .eq('user_id', alreadyRegistered.id)
          .maybeSingle();

      if (existingMembershipError) throw existingMembershipError;

      if (existingMembership) {
        return res.status(409).json({
          success: false,
          message: 'This person is already a member of your workspace.',
        });
      }

      return res.status(409).json({
        success: false,
        message:
          'This email already has an Orbit account. Existing-account invitations are not supported yet.',
      });
    }

    const { data: invitationRecord, error: recordError } =
      await supabaseAdmin
        .from('workspace_invitations')
        .insert({
          email: normalizedEmail,
          workspace_id: normalizedWorkspaceId,
          invited_by: user.id,
          status: 'pending',
        })
        .select('id')
        .single();

    if (recordError) {
      if (recordError.code === '23505') {
        return res.status(409).json({
          success: false,
          message: 'A pending invitation already exists for this email.',
        });
      }

      throw recordError;
    }

    invitationRecordId = invitationRecord.id;

    const appUrl = process.env.APP_URL?.replace(/\/+$/, '');

    if (!appUrl) {
      throw new Error(
        'APP_URL is missing from backend environment variables.'
      );
    }

    const { data: invitation, error: invitationError } =
      await supabaseAdmin.auth.admin.inviteUserByEmail(
        normalizedEmail,
        {
          data: {
            invited_workspace_id: normalizedWorkspaceId,
            invited_by: user.id,
          },
          redirectTo: `${appUrl}/accept-invitation`,
        }
      );

    if (invitationError) throw invitationError;

    return res.status(200).json({
      success: true,
      message: 'Invitation email sent successfully.',
      invitedUserId: invitation.user?.id,
    });
  } catch (error) {
    console.error('Invitation error:', error.message);

    if (invitationRecordId && supabaseAdmin) {
      const { error: cleanupError } = await supabaseAdmin
        .from('workspace_invitations')
        .delete()
        .eq('id', invitationRecordId)
        .eq('status', 'pending');

      if (cleanupError) {
        console.error('Invitation cleanup error:', cleanupError.message);
      }
    }

    return res.status(500).json({
      success: false,
      message: error.message || 'Unable to send invitation.',
    });
  }
});

// Accept invitation and add the verified user to the invited workspace
app.post('/api/invitations/accept', authenticateUser, async (req, res) => {
  try {
    if (!supabaseAdmin) {
      return res.status(500).json({
        success: false,
        message: 'Invitation service is not configured.',
      });
    }

    const user = req.user;
    const { fullName } = req.body;

    if (!user.email) {
      return res.status(400).json({
        success: false,
        message: 'Your account email could not be verified.',
      });
    }

    if (typeof fullName !== 'string' || fullName.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your full name.',
      });
    }

    const normalizedEmail = user.email.trim().toLowerCase();
    const invitedWorkspaceId = user.user_metadata?.invited_workspace_id;
    const invitedBy = user.user_metadata?.invited_by;

    if (!invitedWorkspaceId || !invitedBy) {
      return res.status(403).json({
        success: false,
        message: 'Your account does not contain valid invitation details.',
      });
    }

    const { data: invitation, error: invitationError } =
      await supabaseAdmin
        .from('workspace_invitations')
        .select('id, email, workspace_id, invited_by, status')
        .eq('email', normalizedEmail)
        .eq('workspace_id', invitedWorkspaceId)
        .eq('invited_by', invitedBy)
        .eq('status', 'pending')
        .maybeSingle();

    if (invitationError) throw invitationError;

    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: 'No valid pending invitation was found for this account.',
      });
    }

    if (
      invitation.email.trim().toLowerCase() !== normalizedEmail ||
      invitation.workspace_id !== invitedWorkspaceId ||
      invitation.invited_by !== invitedBy
    ) {
      return res.status(403).json({
        success: false,
        message: 'This invitation does not belong to your account.',
      });
    }

    const cleanName = fullName.trim();

    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .upsert(
        {
          id: user.id,
          full_name: cleanName,
        },
        {
          onConflict: 'id',
        }
      );

    if (profileError) throw profileError;

    const { error: metadataError } =
      await supabaseAdmin.auth.admin.updateUserById(user.id, {
        user_metadata: {
          ...user.user_metadata,
          full_name: cleanName,
          name: cleanName,
        },
      });

    if (metadataError) throw metadataError;

    const { error: membershipError } = await supabaseAdmin
      .from('workspace_members')
      .upsert(
        {
          workspace_id: invitation.workspace_id,
          user_id: user.id,
          role: 'member',
        },
        {
          onConflict: 'workspace_id,user_id',
        }
      );

    if (membershipError) throw membershipError;

    const { data: acceptedInvitation, error: updateError } =
      await supabaseAdmin
        .from('workspace_invitations')
        .update({ status: 'accepted' })
        .eq('id', invitation.id)
        .eq('status', 'pending')
        .select('id')
        .maybeSingle();

    if (updateError) throw updateError;

    if (!acceptedInvitation) {
      return res.status(409).json({
        success: false,
        message:
          'This invitation has already been accepted or is no longer valid.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Invitation accepted. Welcome to your workspace!',
      workspaceId: invitation.workspace_id,
    });
  } catch (error) {
    console.error('Invitation acceptance error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to accept the invitation. Please try again.',
    });
  }
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Orbit backend running at http://localhost:${PORT}`);
});
