
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 4000;

// Supabase connection using the publishable key
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_PUBLISHABLE_KEY
);

// Admin connection — secret key stays on the backend only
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

// Middleware
app.use(cors());
app.use(express.json());

// Welcome route
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to Orbit API 🚀',
    status: 'Backend is running successfully',
  });
});

// Health check route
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

// Test Supabase database connection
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
    console.error('Supabase error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Database connection test failed',
      error: error.message,
    });
  }
});

// Invite a member to a workspace
app.post('/api/invitations', async (req, res) => {
  try {
    if (!supabaseAdmin) {
      return res.status(500).json({
        success: false,
        message: 'Invitation service is not configured on the server.',
      });
    }

    // Verify the logged-in user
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
      !email.trim() ||
      typeof workspaceId !== 'string' ||
      !workspaceId.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'A valid email and workspace ID are required.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check that the requester is an owner of this workspace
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

    // Send the invitation email
    const { data: invitation, error: invitationError } =
      await supabaseAdmin.auth.admin.inviteUserByEmail(
        normalizedEmail,
        {
          data: {
            invited_workspace_id: workspaceId,
            invited_by: user.id,
          },
          ...(process.env.APP_URL
            ? {
                redirectTo: process.env.APP_URL,
              }
            : {}),
        }
      );

    if (invitationError) throw invitationError;

    res.status(200).json({
      success: true,
      message: 'Invitation email sent successfully.',
      invitedUserId: invitation.user?.id,
    });
  } catch (error) {
    console.error('Invitation error:', error.message);

    res.status(500).json({
      success: false,
      message: error.message || 'Unable to send invitation.',
    });
  }
});

// Handle unknown routes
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
