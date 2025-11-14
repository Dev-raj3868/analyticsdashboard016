# Analytics Service API Documentation

A high-performance backend service for capturing and reporting website analytics events.

## Architecture Overview

The service consists of three main components:

1. **Ingestion API** - Ultra-fast event capture
2. **Background Processor** - Asynchronous event processing
3. **Reporting API** - Aggregated analytics retrieval

### Database Schema

#### `events_queue` Table
Temporary storage for incoming events with optimized indexing for fast writes.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| site_id | TEXT | Site identifier |
| event_type | TEXT | Type of event (e.g., page_view) |
| path | TEXT | URL path |
| user_id | TEXT | User identifier (optional) |
| timestamp | TIMESTAMPTZ | Event timestamp |
| status | TEXT | Processing status (pending/processed/failed) |
| error_message | TEXT | Error details if failed |
| created_at | TIMESTAMPTZ | Queue insertion time |

#### `events` Table
Processed events optimized for fast querying and aggregation.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| site_id | TEXT | Site identifier |
| event_type | TEXT | Type of event |
| path | TEXT | URL path |
| user_id | TEXT | User identifier (optional) |
| timestamp | TIMESTAMPTZ | Event timestamp |
| date | DATE | Extracted date for efficient querying |
| created_at | TIMESTAMPTZ | Processing time |

**Indexes:**
- `idx_events_queue_status` - Fast pending event lookup
- `idx_events_site_date` - Efficient date-based queries
- `idx_events_timestamp` - Time-series queries
- `idx_events_path` - Path aggregation
- `idx_events_user` - User tracking

## API Endpoints

### 1. Ingestion API (POST /event)

**Endpoint:** `POST {SUPABASE_URL}/functions/v1/ingest-event`

**Purpose:** Accept events as fast as possible and queue for processing.

**Request Body:**
```json
{
  "site_id": "site-abc-123",
  "event_type": "page_view",
  "path": "/pricing",
  "user_id": "user-xyz-789",
  "timestamp": "2025-11-12T19:30:01Z"
}
```

**Required Fields:**
- `site_id` - Site identifier
- `event_type` - Event type
- `path` - URL path
- `timestamp` - ISO 8601 timestamp

**Optional Fields:**
- `user_id` - User identifier for unique user tracking

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Event queued for processing",
  "processing_time_ms": "5.23"
}
```

**Error Responses:**
- `400 Bad Request` - Missing required fields or invalid timestamp
- `500 Internal Server Error` - Server error

**Performance:**
- Target response time: < 50ms
- No blocking database writes
- Immediate acknowledgment

**Example:**
```bash
curl -X POST \
  https://your-project.supabase.co/functions/v1/ingest-event \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "site-abc-123",
    "event_type": "page_view",
    "path": "/pricing",
    "user_id": "user-xyz-789",
    "timestamp": "2025-11-12T19:30:01Z"
  }'
```

### 2. Background Processor (POST /process-events)

**Endpoint:** `POST {SUPABASE_URL}/functions/v1/process-events`

**Purpose:** Process queued events and move to analytics database.

**Query Parameters:**
- `batch_size` (optional) - Number of events to process (default: 100)

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Batch processing completed",
  "processed_count": 95,
  "failed_count": 5,
  "total_attempted": 100,
  "processing_time_ms": "234.56"
}
```

**Processing Flow:**
1. Fetch pending events from queue (ordered by creation time)
2. Process events in parallel
3. Insert into `events` table with extracted date
4. Update queue status to `processed` or `failed`

**Production Deployment:**
In production, this function should be triggered:
- Via cron job (every 1-5 minutes)
- Via database trigger on queue inserts
- Via scheduled serverless function

**Example:**
```bash
curl -X POST \
  https://your-project.supabase.co/functions/v1/process-events?batch_size=50
```

### 3. Reporting API (GET /stats)

**Endpoint:** `GET {SUPABASE_URL}/functions/v1/get-stats`

**Purpose:** Retrieve aggregated analytics data.

**Query Parameters:**
- `site_id` (required) - Site identifier
- `date` (optional) - Specific date in YYYY-MM-DD format

**Success Response (200 OK):**
```json
{
  "site_id": "site-abc-123",
  "date": "2025-11-12",
  "total_views": 1450,
  "unique_users": 212,
  "top_paths": [
    { "path": "/pricing", "views": 700 },
    { "path": "/blog/post-1", "views": 500 },
    { "path": "/", "views": 250 }
  ]
}
```

**Response Fields:**
- `site_id` - Queried site identifier
- `date` - Queried date or "all" if not specified
- `total_views` - Total page views
- `unique_users` - Count of unique user IDs
- `top_paths` - Top 10 most visited paths

**Example:**
```bash
# Get all-time stats
curl "https://your-project.supabase.co/functions/v1/get-stats?site_id=site-abc-123"

# Get stats for specific date
curl "https://your-project.supabase.co/functions/v1/get-stats?site_id=site-abc-123&date=2025-11-12"
```

## Performance Characteristics

### Ingestion
- **Target latency:** < 50ms per request
- **Throughput:** > 1000 events/second
- **Method:** Async queue with immediate acknowledgment

### Processing
- **Batch size:** 100 events (configurable)
- **Parallel processing:** Yes
- **Error handling:** Failed events marked in queue

### Reporting
- **Query optimization:** Indexed on site_id, date, path
- **Aggregation:** In-memory aggregation for statistics
- **Top paths:** Limited to top 10 for performance

## Scaling Considerations

### High Volume Ingestion
1. **Horizontal scaling:** Deploy multiple edge function instances
2. **Database optimization:** 
   - Partitioning by date for `events` table
   - Regular cleanup of processed queue items
3. **Caching:** Add Redis for frequently accessed stats

### Processing Queue
1. **Multiple workers:** Run processor in parallel with batch locks
2. **Dead letter queue:** Handle repeatedly failed events
3. **Monitoring:** Alert on queue depth

### Reporting
1. **Materialized views:** Pre-aggregate common queries
2. **CDN caching:** Cache stats responses
3. **Time-based aggregation:** Store daily/hourly aggregates

## Security

### RLS Policies
- Queue table: Public insert allowed, service role for updates
- Events table: Public read allowed, service role for writes
- All edge functions: JWT verification disabled for public access

**Note:** For production deployment, consider:
- API key authentication for ingestion
- Rate limiting per site_id
- IP-based access control

## Testing

Use the included web interface at `/` to test all three endpoints:
1. Ingest sample events
2. Trigger processing
3. View aggregated statistics

## Monitoring

Recommended monitoring metrics:
- Ingestion latency (P50, P95, P99)
- Queue depth
- Processing rate
- Failed event count
- Query response times

## Error Handling

All endpoints return structured error responses:
```json
{
  "error": "Error category",
  "message": "Detailed error message",
  "details": "Additional context"
}
```

## Development

The service is built using:
- **Database:** PostgreSQL (Supabase)
- **Functions:** Deno edge functions
- **Runtime:** Supabase Edge Runtime

All edge functions automatically deploy when code is pushed.
