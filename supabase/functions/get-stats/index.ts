import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface TopPath {
  path: string;
  views: number;
}

interface TimeSeriesDataPoint {
  period: string;
  views: number;
  unique_users: number;
}

interface StatsResponse {
  site_id: string;
  date: string;
  total_views: number;
  unique_users: number;
  top_paths: TopPath[];
  time_series?: TimeSeriesDataPoint[];
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const startTime = performance.now();
    
    // Parse query parameters
    const url = new URL(req.url);
    const siteId = url.searchParams.get('site_id');
    const date = url.searchParams.get('date');
    const granularity = url.searchParams.get('granularity') || 'daily'; // 'hourly' or 'daily'

    // Validate required parameters
    if (!siteId) {
      console.error('Validation failed: missing site_id parameter');
      return new Response(
        JSON.stringify({ 
          error: 'Missing required parameter: site_id' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    // Build query
    let query = supabase
      .from('events')
      .select('*')
      .eq('site_id', siteId);

    // Add date filter if provided
    if (date) {
      query = query.eq('date', date);
    }

    // Fetch events
    const { data: events, error: fetchError } = await query;

    if (fetchError) {
      console.error('Error fetching events:', fetchError);
      return new Response(
        JSON.stringify({ 
          error: 'Failed to fetch events',
          details: fetchError.message
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    if (!events || events.length === 0) {
      console.log(`No events found for site_id: ${siteId}, date: ${date || 'all'}`);
      return new Response(
        JSON.stringify({
          site_id: siteId,
          date: date || 'all',
          total_views: 0,
          unique_users: 0,
          top_paths: []
        } as StatsResponse),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Calculate statistics
    const totalViews = events.length;
    
    // Count unique users (excluding null user_ids)
    const uniqueUserIds = new Set(events.filter(e => e.user_id).map(e => e.user_id));
    const uniqueUsers = uniqueUserIds.size;

    // Calculate top paths
    const pathCounts: Record<string, number> = {};
    events.forEach(event => {
      pathCounts[event.path] = (pathCounts[event.path] || 0) + 1;
    });

    const topPaths: TopPath[] = Object.entries(pathCounts)
      .map(([path, views]) => ({ path, views }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 10); // Top 10 paths

    // Calculate time series data
    let timeSeries: TimeSeriesDataPoint[] = [];
    if (events.length > 0) {
      const timeMap: Record<string, { views: number; users: Set<string> }> = {};
      
      events.forEach(event => {
        let period: string;
        const timestamp = new Date(event.timestamp);
        
        if (granularity === 'hourly') {
          period = `${timestamp.toISOString().slice(0, 13)}:00`;
        } else {
          period = timestamp.toISOString().slice(0, 10);
        }
        
        if (!timeMap[period]) {
          timeMap[period] = { views: 0, users: new Set() };
        }
        
        timeMap[period].views++;
        if (event.user_id) {
          timeMap[period].users.add(event.user_id);
        }
      });
      
      timeSeries = Object.entries(timeMap)
        .map(([period, data]) => ({
          period,
          views: data.views,
          unique_users: data.users.size
        }))
        .sort((a, b) => a.period.localeCompare(b.period));
    }

    const endTime = performance.now();
    const duration = endTime - startTime;

    console.log(`Stats generated in ${duration.toFixed(2)}ms for site_id: ${siteId}, date: ${date || 'all'}`);

    const response: StatsResponse = {
      site_id: siteId,
      date: date || 'all',
      total_views: totalViews,
      unique_users: uniqueUsers,
      top_paths: topPaths,
      time_series: timeSeries
    };

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Unexpected error in get-stats:', error);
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
