import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';
import { OAuth2Client } from 'google-auth-library';
import dotenv from 'dotenv';
dotenv.config();

const app = express();
const port = 3002;

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());

const GOOGLE_CLIENT_ID = '999958886943-i9dho0k3utka124o1r8nl67in4sthbrv.apps.googleusercontent.com';
const client = new OAuth2Client(GOOGLE_CLIENT_ID);

app.post('/api/get-address', async (req, res) => {
  try {
    const { credential } = req.body;
    if (!credential) {
      return res.status(400).json({ error: 'Missing credential' });
    }

    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.sub) {
      return res.status(400).json({ error: 'Invalid token payload' });
    }
    const userId = payload.sub;

    const apiUrl = process.env.HOSTED_HCV_SERVER + '/v1/address';
    const apiRes = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: userId }),
    });
    if (!apiRes.ok) {
      return res.status(502).json({ error: 'Failed to fetch address' });
    }
    const data = await apiRes.json();
    if (!data.address) {
      return res.status(502).json({ error: 'No address in response' });
    }
    res.json({ address: data.address });
  } catch (err) {
    console.error('Error in /api/get-address:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(port, () => {
  console.log(`Google Auth proxy server running at http://localhost:${port}`);
});