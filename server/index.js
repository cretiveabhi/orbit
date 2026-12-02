
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 4000;

// Normal Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_PUBLISHABLE_KEY
);

// Secure admin client (backend only)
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

// Welcome route
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to Orbit API 🚀',
    status: 'Backend is running successfully',
  });
});

// Health check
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

// Database test
app.get('/api/db-test', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('orbit_connection_test')
      .select('*')
      .limit(5);

    if (error) throw error;

    res.json({
      success: true,
      message: 'Orbit is connected to Supabase!',
      records: data,
    });
  } catch (error) {
    console.error('Database error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Database connection test failed',
    });
  }
});

// Send workspace invitation
app.post('/api/invitations', async (req, res) => {
  let invitationRecordId = null;

  try {
    if (!supabaseAdmin) {
      return res.status(500).json({
        success: false,
        message: 'Invitation service is not configured.',
      });
    }

    // Authenticate the requester
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    const token = authHeader.split(' ')[1];

    const { data: authData, error: authError } =
      await supabase.auth.getUser(token);

    if (authError || !authData.user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired login session.',
      });
    }

    const user = authData.user;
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

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    if (normalizedEmail === user.email?.toLowerCase()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot invite yourself.',
      });
    }

    // Verify workspace ownership
    const { data: membership, error: membershipError } =
      await supabaseAdmin
        .from('workspace_members')
        .select('role')
        .eq('workspace_id', workspaceId)
        .eq('user_id', user.id)
        .maybeSingle();

    if (membershipError) throw membershipError;

    if (!membership || membership.role !== 'owner') {
      return res.status(403).json({
        success: false,
        message: 'Only the workspace owner can invite members.',
      });
    }

    // Save invitation before sending email
    const { data: invitationRecord, error: recordError } =
      await supabaseAdmin
        .from('workspace_invitations')
        .insert({
          email: normalizedEmail,
          workspace_id: workspaceId,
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

    // Send Supabase invitation email
    const { data: invitation, error: invitationError } =
      await supabaseAdmin.auth.admin.inviteUserByEmail(
        normalizedEmail,
        {
          data: {
            invited_workspace_id: workspaceId,
            invited_by: user.id,
          },
          redirectTo: process.env.APP_URL,
        }
      );

    if (invitationError) {
      throw invitationError;
    }

    return res.status(200).json({
      success: true,
      message: 'Invitation email sent successfully.',
      invitedUserId: invitation.user?.id,
    });

  } catch (error) {
    console.error('Invitation error:', error.message);

    // Remove pending record if sending the email failed
    if (invitationRecordId && supabaseAdmin) {
      await supabaseAdmin
        .from('workspace_invitations')
        .delete()
        .eq('id', invitationRecordId);
    }

    return res.status(500).json({
      success: false,
      message: error.message || 'Unable to send invitation.',
    });
  }
});

// Unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Orbit backend running at http://localhost:${PORT}`);
});
