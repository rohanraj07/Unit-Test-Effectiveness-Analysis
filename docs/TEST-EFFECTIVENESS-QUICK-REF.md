# TEST EFFECTIVENESS - QUICK REFERENCE
## For Angular + NestJS Developers

**Print this. Post it on your desk. Review before writing tests.**

---

## ❌ ANTI-PATTERNS (DON'T DO THIS)

### Pattern 1: Shallow Tests
```typescript
// ❌ BAD: Tests nothing
it('should create', () => {
  expect(component).toBeTruthy();
});

// ✅ GOOD: Tests behavior
it('should load user data on init', fakeAsync(() => {
  fixture.detectChanges();
  const req = httpMock.expectOne('/api/user');
  req.flush({ name: 'John' });
  expect(component.user.name).toBe('John');
}));
```

### Pattern 2: Empty Mocks
```typescript
// ❌ BAD: Unrealistic mock
{ provide: UserService, useValue: {} }

// ✅ GOOD: Realistic mock
{ 
  provide: UserService, 
  useValue: { 
    getUser: jest.fn().mockResolvedValue({ id: 1, name: 'John' })
  } 
}
```

### Pattern 3: Async Without Handling
```typescript
// ❌ BAD: Never calls done() or uses fakeAsync
it('should fetch data', (done) => {
  service.getData().subscribe(data => {
    expect(data).toBeDefined();
    // Missing: done()
  });
});

// ✅ GOOD: Uses fakeAsync or calls done()
it('should fetch data', fakeAsync(() => {
  service.getData().subscribe(data => {
    expect(data).toBeDefined();
  });
  tick(); // Simulate async
}));
```

### Pattern 4: Only .toHaveBeenCalled()
```typescript
// ❌ BAD: Doesn't verify arguments
expect(spy).toHaveBeenCalled();

// ✅ GOOD: Verifies correct arguments
expect(spy).toHaveBeenCalledWith(expectedArg1, expectedArg2);
```

### Pattern 5: No Error Cases
```typescript
// ❌ BAD: Only happy path
it('should create user', async () => {
  const result = await service.create(validDto);
  expect(result).toBeDefined();
});

// ✅ GOOD: Happy + error paths
describe('create', () => {
  it('should create with valid data', async () => {
    const result = await service.create(validDto);
    expect(result.id).toBeDefined();
  });

  it('should reject with invalid email', async () => {
    await expect(service.create({ email: 'invalid' })).rejects.toThrow();
  });

  it('should handle database errors', async () => {
    jest.spyOn(repo, 'save').mockRejectedValue(new Error('DB error'));
    await expect(service.create(validDto)).rejects.toThrow();
  });
});
```

### Pattern 6: Skipped Tests
```typescript
// ❌ BAD: Never commit skipped tests
it.skip('should do X', () => { ... });
describe.skip('Feature', () => { ... });

// ✅ GOOD: Complete the test or remove it
it('should do X', () => {
  // Implementation
});
```

---

## ✅ TEST STRUCTURE (DO THIS)

### The Golden Pattern: Arrange/Act/Assert
```typescript
it('should authenticate valid user with correct password', fakeAsync(() => {
  // ARRANGE: Set up test data
  const credentials = { email: 'test@example.com', password: 'ValidPass123!' };
  const expectedUser = { id: 1, email: 'test@example.com', role: 'user' };
  jest.spyOn(authService, 'validatePassword').mockResolvedValue(true);
  jest.spyOn(userRepository, 'findByEmail').mockResolvedValue(expectedUser);

  // ACT: Execute the code being tested
  const result = service.authenticate(credentials);

  // ASSERT: Verify the result
  expect(result.id).toBe(1);
  expect(authService.validatePassword).toHaveBeenCalledWith(
    'ValidPass123!',
    expect.any(String)
  );
  tick();
}));
```

### Test Naming Pattern: What/Given/Then
```typescript
// ❌ Generic
it('should authenticate', () => { });

// ✅ Specific
it('should authenticate valid user with correct password', () => { });
it('should reject user with incorrect password', () => { });
it('should throw error when user not found', () => { });
```

### Angular: Component Testing Checklist
```typescript
✅ Setup TestBed with real dependencies (minimal mocking)
✅ Use HttpTestingController for HTTP calls
✅ Call fixture.detectChanges() after input changes
✅ Verify @Input bindings with real values
✅ Verify @Output events are emitted
✅ Test template rendering with query selectors
✅ Verify subscription cleanup in ngOnDestroy
✅ Test error states and loading states
✅ Use fakeAsync/tick for async operations
```

### NestJS: Service Testing Checklist
```typescript
✅ Test all public methods (happy + error paths)
✅ Verify repository method calls with correct arguments
✅ Use .toHaveBeenCalledWith() not just .toHaveBeenCalled()
✅ Mock dependencies realistically (not empty objects)
✅ Test DTO validation with class-validator
✅ Test error scenarios (throw, reject, constraint violations)
✅ Verify return types and values exactly
✅ Test transaction/rollback scenarios if applicable
```

### NestJS: Guard Testing Checklist
```typescript
✅ Test canActivate() returns true for valid requests
✅ Test canActivate() returns false or throws for invalid requests
✅ Test with real JWT validation (not stubbed)
✅ Test edge cases (expired tokens, invalid signatures)
✅ Test both allowed and denied paths
```

---

## 🎯 MUTATION TESTING (What We're Really Testing)

Tests should catch intentional bugs. If they don't, they're theater.

### Mutation 1: Boundary Changes
```typescript
// Original code
if (age >= 18) return 'ADULT';

// Mutated code (your test should catch this)
if (age > 18) return 'ADULT';

// Test that catches it:
it('should classify 18-year-old as adult', () => {
  expect(classify(18)).toBe('ADULT');
});
```

### Mutation 2: Return Value Changes
```typescript
// Original
return true;

// Mutated
return false;

// Test that catches it:
it('should return true when valid', () => {
  expect(service.isValid(data)).toBe(true); // ✅ Catches mutation
  // NOT: expect(service.isValid(data)).toBeTruthy(); // ❌ Might miss
});
```

### Mutation 3: Removed Conditions
```typescript
// Original
if (role === 'admin') { return true; }
return false;

// Mutated (entire if removed)
return true; // or return false;

// Test that catches it:
it('should allow admin role', () => {
  expect(canAccess('admin')).toBe(true);
});
it('should deny non-admin role', () => {
  expect(canAccess('user')).toBe(false);
});
```

---

## 📊 COVERAGE ≠ EFFECTIVENESS

| Metric | What It Measures | How Good Is It? |
|--------|------------------|-----------------|
| Line Coverage | Did we run the line? | 🟡 Can be misleading |
| Branch Coverage | Did we test both if branches? | 🟢 Better than line |
| Mutation Score | Do tests catch bugs? | 🟢🟢 **Best indicator** |

**Rule of Thumb:**
- Line Coverage 80%+ = Maybe good
- Branch Coverage 75%+ = Likely good
- **Mutation Score 75%+ = Definitely good** ✅

---

## 🔧 QUICK FIXES

### Fix: Test Times Out
```typescript
// ❌ Forgot to handle async
it('should fetch data', () => {
  service.getData();
});

// ✅ Use fakeAsync
it('should fetch data', fakeAsync(() => {
  service.getData();
  tick();
}));

// ✅ Or use done callback
it('should fetch data', (done) => {
  service.getData().subscribe(() => {
    expect(true).toBe(true);
    done();
  });
});
```

### Fix: HTTP Not Mocked
```typescript
// ❌ Forgot HttpTestingController
TestBed.configureTestingModule({
  declarations: [MyComponent]
});

// ✅ Add HttpTestingModule
TestBed.configureTestingModule({
  declarations: [MyComponent],
  imports: [HttpClientTestingModule] // ← Add this
});

const httpMock = TestBed.inject(HttpTestingController);
```

### Fix: Change Detection Not Triggered
```typescript
// ❌ Component doesn't detect input change
component.data = newData;
expect(component.output).toBe(expected); // Stale!

// ✅ Call detectChanges after change
component.data = newData;
fixture.detectChanges(); // ← Add this
expect(component.output).toBe(expected);
```

### Fix: Mock Isn't Realistic
```typescript
// ❌ Empty mock
{ provide: Service, useValue: {} }

// ✅ Mock with factory function
const createMockService = () => ({
  getData: jest.fn().mockResolvedValue([1, 2, 3]),
  delete: jest.fn().mockResolvedValue(true)
});
{ provide: Service, useValue: createMockService() }
```

---

## 🚨 RED FLAGS

🚨 **STOP** and refactor immediately if you see:

- [ ] Test with no assertions (`expect()`)
- [ ] Test that only uses `.toBeTruthy()` or `.toBeDefined()`
- [ ] Mock with empty object `{}`
- [ ] HTTP call without verification (no `expectOne()`)
- [ ] Test in `xit()` or `it.skip()`
- [ ] Async test without `fakeAsync`, `done`, or `await`
- [ ] No error case tests (`catch`, `throw`, `reject`)
- [ ] Database/API call that actually runs (should be mocked)
- [ ] Hardcoded delays like `setTimeout(() => {}, 1000)` (use `fakeAsync`)
- [ ] Test name that just says "should work" (too vague)

---

## 💡 TIPS & TRICKS

### Tip 1: Use factory functions for test data
```typescript
const createTestUser = (overrides = {}) => ({
  id: 1,
  email: 'test@example.com',
  role: 'user',
  ...overrides
});

// Each test gets fresh data
const admin = createTestUser({ role: 'admin' });
const guest = createTestUser({ role: 'guest' });
```

### Tip 2: Group tests with describe()
```typescript
describe('UserService', () => {
  describe('create', () => {
    it('should create with valid data', () => { });
    it('should reject invalid email', () => { });
  });

  describe('delete', () => {
    it('should delete existing user', () => { });
    it('should throw error for non-existent user', () => { });
  });
});
```

### Tip 3: Use spy mocking for existing services
```typescript
// Spy on real method, override return
jest.spyOn(service, 'getData').mockResolvedValue([1, 2, 3]);

// Can also check it was called correctly
expect(service.getData).toHaveBeenCalledWith(expectedArgs);
```

### Tip 4: Test error paths with specific errors
```typescript
it('should handle 404 errors', async () => {
  jest.spyOn(http, 'get').mockRejectedValue(
    new HttpErrorResponse({ status: 404, statusText: 'Not Found' })
  );

  await expect(service.getUser(1)).rejects.toThrow('User not found');
});
```

### Tip 5: Use beforeEach for common setup
```typescript
describe('Component', () => {
  let component: Component;
  let fixture: ComponentFixture<Component>;

  beforeEach(async () => {
    // Common setup runs before each test
    TestBed.configureTestingModule({...}).compileComponents();
    fixture = TestBed.createComponent(Component);
    component = fixture.componentInstance;
  });

  it('test 1', () => { });
  it('test 2', () => { }); // Uses setup from beforeEach
});
```

---

## 📚 RESOURCES

**Reading:**
- [Jest Documentation](https://jestjs.io/)
- [Testing Library Best Practices](https://testing-library.com/docs/)
- [Angular Testing Guide](https://angular.io/guide/testing)
- [NestJS Testing](https://docs.nestjs.com/fundamentals/testing)

**Tools:**
- [Stryker.js Mutation Testing](https://stryker-mutator.io/)
- [Istanbul Code Coverage](https://istanbul.js.org/)
- [Jest Coverage Reports](https://jestjs.io/docs/coverage)

**Internal Resources:**
- Test Effectiveness Skill: `test-effectiveness-audit-skill.md`
- Prompt Templates: `test-audit-prompt-templates.md`
- Implementation Guide: `implementation-guide.md`

---

## ❓ QUESTIONS?

- **How do I write better tests?** → Check "TEST STRUCTURE" section above
- **What's the difference between mocking and stubbing?** → Mock = verify calls, Stub = provide return value
- **How do I test async code?** → Use `fakeAsync`/`tick`, `done()` callback, or `await`
- **Can my test be too thorough?** → No, but watch for tests that over-test implementation details
- **When should I use `.toBeTruthy()` vs `.toEqual()`?** → Only use `.toBeTruthy()` for actual booleans; use `.toEqual()` for specific values

---

**Last Updated:** 2024  
**Version:** 1.0  
**Questions? DM the Principal Test Architect**
