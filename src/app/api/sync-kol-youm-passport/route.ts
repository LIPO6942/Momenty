import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const apiKey = process.env.MOMENTY_API_KEY;
    if (!apiKey) {
      console.error('[Sync Kol Youm Passport] MOMENTY_API_KEY is not set');
      return NextResponse.json(
        { success: false, error: 'Server configuration error' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const cleanEmail = typeof body?.userEmail === 'string' ? body.userEmail.trim().toLowerCase() : '';
    const visitedCountries = Array.isArray(body?.visitedCountries) ? body.visitedCountries : [];

    if (!cleanEmail || visitedCountries.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Missing userEmail or visitedCountries' },
        { status: 400 }
      );
    }

    const targetUrl = 'https://kol-youm-app.vercel.app/api/external-passport';
    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-API-Key': apiKey,
      },
      body: JSON.stringify({
        userEmail: cleanEmail,
        visitedCountries,
        action: 'replace',
      }),
      redirect: 'follow',
    });

    const text = await response.text().catch(() => 'No body');
    if (!response.ok) {
      console.error(`[Sync Kol Youm Passport] Error ${response.status}:`, text.slice(0, 200));
      return NextResponse.json(
        { success: false, error: `Kol Youm Passport API error: ${response.status}` },
        { status: response.status }
      );
    }

    const result = JSON.parse(text);
    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('[Sync Kol Youm Passport] Unexpected error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
