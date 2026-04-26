import os
import json
import time
import logging
import redis
from pymongo import MongoClient
from bson import ObjectId
from datetime import datetime

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s')
log = logging.getLogger(__name__)

REDIS_URL  = os.getenv('REDIS_URL', 'redis://localhost:6379')
MONGO_URI  = os.getenv('MONGO_URI', 'mongodb://localhost:27017/aitasks')
QUEUE_NAME = 'task_queue'

# Connect
r     = redis.from_url(REDIS_URL, decode_responses=True)
mongo = MongoClient(MONGO_URI)
db    = mongo.get_default_database()
tasks = db['tasks']


def process_operation(text: str, operation: str) -> str:
    ops = {
        'uppercase':  lambda t: t.upper(),
        'lowercase':  lambda t: t.lower(),
        'reverse':    lambda t: t[::-1],
        'wordcount':  lambda t: str(len(t.split()))
    }
    fn = ops.get(operation)
    if not fn:
        raise ValueError(f"Unknown operation: {operation}")
    return fn(text)


def add_log(task_id, message):
    tasks.update_one(
        {'_id': ObjectId(task_id)},
        {'$push': {'logs': {'message': message, 'timestamp': datetime.utcnow()}}}
    )


def process_job(job: dict):
    task_id   = job['taskId']
    input_text = job['inputText']
    operation  = job['operation']

    log.info(f"Processing task {task_id} | op={operation}")

    # Mark as running
    tasks.update_one({'_id': ObjectId(task_id)}, {'$set': {'status': 'running'}})
    add_log(task_id, f"Started processing operation: {operation}")

    try:
        result = process_operation(input_text, operation)
        add_log(task_id, f"Operation completed successfully")
        tasks.update_one(
            {'_id': ObjectId(task_id)},
            {'$set': {'status': 'success', 'result': result}}
        )
        log.info(f"Task {task_id} completed")
    except Exception as e:
        add_log(task_id, f"Error: {str(e)}")
        tasks.update_one(
            {'_id': ObjectId(task_id)},
            {'$set': {'status': 'failed', 'result': str(e)}}
        )
        log.error(f"Task {task_id} failed: {e}")


def main():
    log.info("Worker started, waiting for jobs...")
    while True:
        try:
            # Blocking pop — waits up to 5 seconds
            item = r.brpop(QUEUE_NAME, timeout=5)
            if item:
                _, payload = item
                job = json.loads(payload)
                process_job(job)
        except redis.exceptions.ConnectionError:
            log.error("Redis connection lost, retrying in 5s...")
            time.sleep(5)
        except Exception as e:
            log.error(f"Unexpected error: {e}")
            time.sleep(1)


if __name__ == '__main__':
    main()
