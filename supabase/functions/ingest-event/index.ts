import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface EventPayload {
  site_id: string;
  event_type: string;
  path: string;
  user_id?: string;
  timestamp: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const startTime = performance.now();
    
    // Parse request body
    const payload: EventPayload = await req.json();

    // Validate required fields
    if (!payload.site_id || !payload.event_type) {
      console.error('Validation failed: missing required fields', payload);
      return new Response(
        JSON.stringify({ 
          error: 'Missing required fields: site_id and event_type are required' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    if (!payload.path) {
      console.error('Validation failed: missing path', payload);
      return new Response(
        JSON.stringify({ 
          error: 'Missing required field: path' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    if (!payload.timestamp) {
      console.error('Validation failed: missing timestamp', payload);
      return new Response(
        JSON.stringify({ 
          error: 'Missing required field: timestamp' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Validate timestamp format
    const timestamp = new Date(payload.timestamp);
    if (isNaN(timestamp.getTime())) {
      console.error('Validation failed: invalid timestamp format', payload.timestamp);
      return new Response(
        JSON.stringify({ 
          error: 'Invalid timestamp format. Expected ISO 8601 format (e.g., 2025-11-12T19:30:01Z)' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Create Supabase client with service role for bypassing RLS
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Insert into queue (fast operation, no waiting)
    const { error: insertError } = await supabase
      .from('events_queue')
      .insert({
        site_id: payload.site_id,
        event_type: payload.event_type,
        path: payload.path,
        user_id: payload.user_id || null,
        timestamp: payload.timestamp,
        status: 'pending'
      });

    if (insertError) {
      console.error('Database insert error:', insertError);
      return new Response(
        JSON.stringify({ 
          error: 'Failed to queue event',
          details: insertError.message
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    const endTime = performance.now();
    const duration = endTime - startTime;

    console.log(`Event queued successfully in ${duration.toFixed(2)}ms`, {
      site_id: payload.site_id,
      event_type: payload.event_type,
      path: payload.path
    });

    // Return immediate success response
    return new Response(
      JSON.stringify({ 
        success: true,
        message: 'Event queued for processing',
        processing_time_ms: duration.toFixed(2)
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Unexpected error in ingest-event:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
