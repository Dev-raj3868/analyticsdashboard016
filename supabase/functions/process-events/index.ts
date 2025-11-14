import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const startTime = performance.now();
    
    // Create Supabase client with service role
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get batch size from query param or default to 100
    const url = new URL(req.url);
    const batchSize = parseInt(url.searchParams.get('batch_size') || '100');

    console.log(`Starting batch processing of up to ${batchSize} events`);

    // Fetch pending events from queue
    const { data: pendingEvents, error: fetchError } = await supabase
      .from('events_queue')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .limit(batchSize);

    if (fetchError) {
      console.error('Error fetching pending events:', fetchError);
      return new Response(
        JSON.stringify({ 
          error: 'Failed to fetch pending events',
          details: fetchError.message
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    if (!pendingEvents || pendingEvents.length === 0) {
      console.log('No pending events to process');
      return new Response(
        JSON.stringify({ 
          success: true,
          message: 'No pending events to process',
          processed_count: 0
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log(`Processing ${pendingEvents.length} events`);

    // Process events in parallel
    const processResults = await Promise.allSettled(
      pendingEvents.map(async (event) => {
        try {
          // Extract date from timestamp for efficient querying
          const eventDate = new Date(event.timestamp);
          const date = eventDate.toISOString().split('T')[0];

          // Insert into events table
          const { error: insertError } = await supabase
            .from('events')
            .insert({
              site_id: event.site_id,
              event_type: event.event_type,
              path: event.path,
              user_id: event.user_id,
              timestamp: event.timestamp,
              date: date
            });

          if (insertError) {
            throw insertError;
          }

          // Mark as processed
          const { error: updateError } = await supabase
            .from('events_queue')
            .update({ status: 'processed' })
            .eq('id', event.id);

          if (updateError) {
            throw updateError;
          }

          return { success: true, id: event.id };
        } catch (error) {
          console.error(`Error processing event ${event.id}:`, error);
          
          // Mark as failed
          await supabase
            .from('events_queue')
            .update({ 
              status: 'failed',
              error_message: error instanceof Error ? error.message : 'Unknown error'
            })
            .eq('id', event.id);

          return { success: false, id: event.id, error };
        }
      })
    );

    const successCount = processResults.filter(r => r.status === 'fulfilled' && r.value.success).length;
    const failedCount = processResults.filter(r => r.status === 'rejected' || (r.status === 'fulfilled' && !r.value.success)).length;

    const endTime = performance.now();
    const duration = endTime - startTime;

    console.log(`Batch processing completed in ${duration.toFixed(2)}ms - Success: ${successCount}, Failed: ${failedCount}`);

    return new Response(
      JSON.stringify({ 
        success: true,
        message: 'Batch processing completed',
        processed_count: successCount,
        failed_count: failedCount,
        total_attempted: pendingEvents.length,
        processing_time_ms: duration.toFixed(2)
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Unexpected error in process-events:', error);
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
