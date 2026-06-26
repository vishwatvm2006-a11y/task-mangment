import { Task } from './src/types';

const BASE_URL = 'http://localhost:5000/api';

async function runTests() {
  console.log('--- STARTING ZENTASK API INTEGRATION TESTS ---');

  const timestamp = Date.now();
  const testUser = {
    username: `testuser_${timestamp}`,
    email: `test_${timestamp}@example.com`,
    password: 'password123'
  };

  let token = '';
  let taskId: number | null = null;

  try {
    // 1. Test Register
    console.log('\n[1/6] Testing User Registration...');
    const registerRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testUser)
    });
    
    const registerData = await registerRes.json() as any;
    if (!registerRes.ok) {
      throw new Error(`Registration failed: ${JSON.stringify(registerData)}`);
    }
    console.log('✓ Registration successful. User ID:', registerData.user.id);
    token = registerData.token;

    // 2. Test Login
    console.log('\n[2/6] Testing User Login...');
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testUser.email,
        password: testUser.password
      })
    });

    const loginData = await loginRes.json() as any;
    if (!loginRes.ok) {
      throw new Error(`Login failed: ${JSON.stringify(loginData)}`);
    }
    console.log('✓ Login successful. Received token.');

    // 3. Test Auth Me Endpoint
    console.log('\n[3/6] Testing User Profile (/me)...');
    const meRes = await fetch(`${BASE_URL}/auth/me`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const meData = await meRes.json() as any;
    if (!meRes.ok) {
      throw new Error(`Profile fetching failed: ${JSON.stringify(meData)}`);
    }
    console.log('✓ Profile retrieved successfully:', meData.user.username);

    // 4. Test Create Task
    console.log('\n[4/6] Testing Task Creation...');
    const newTask = {
      title: 'Verify WebSocket coordination',
      description: 'Write integration script to check REST API operations',
      status: 'in_progress',
      priority: 'high',
      due_date: '2026-12-31'
    };

    const createTaskRes = await fetch(`${BASE_URL}/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(newTask)
    });
    const taskData = await createTaskRes.json() as Task;
    if (!createTaskRes.ok) {
      throw new Error(`Task creation failed: ${JSON.stringify(taskData)}`);
    }
    console.log('✓ Task created successfully. Task ID:', taskData.id, '| Status:', taskData.status);
    taskId = taskData.id;

    // 5. Test List Tasks
    console.log('\n[5/6] Testing Task Retrieval (List)...');
    const listRes = await fetch(`${BASE_URL}/tasks`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const listData = await listRes.json() as Task[];
    if (!listRes.ok) {
      throw new Error(`Task list failed: ${JSON.stringify(listData)}`);
    }
    console.log(`✓ Retrieved ${listData.length} tasks successfully.`);
    if (listData[0].id !== taskId) {
      throw new Error('Retrieved task ID does not match created task ID.');
    }

    // 6. Test Task Update
    console.log('\n[6/6] Testing Task Update (Status Change)...');
    const updateTaskRes = await fetch(`${BASE_URL}/tasks/${taskId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        status: 'done',
        title: 'Verify WebSocket coordination [UPDATED]'
      })
    });
    const updatedTaskData = await updateTaskRes.json() as Task;
    if (!updateTaskRes.ok) {
      throw new Error(`Task update failed: ${JSON.stringify(updatedTaskData)}`);
    }
    console.log('✓ Task updated successfully. New Status:', updatedTaskData.status, '| New Title:', updatedTaskData.title);

    console.log('\n-----------------------------------------------');
    console.log('✓ ALL BACKEND API INTEGRATION TESTS PASSED!');
    console.log('-----------------------------------------------');
  } catch (err: any) {
    console.error('\n❌ TEST RUN FAILED!');
    console.error(err.message || err);
    process.exit(1);
  }
}

runTests();
