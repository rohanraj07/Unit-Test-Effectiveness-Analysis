# Test Effectiveness Audit Skill
## For Enterprise NX Monorepos (Angular + NestJS with Jest)

**Version:** 1.0  
**Author:** Principal Test Architect  
**Context:** Fidelity-scale NX monorepo with shared platform infrastructure  
**Problem:** 100% coverage ≠ effective testing; need to audit for signal vs. noise

---

## I. EXECUTIVE FRAMEWORK: Beyond Coverage Metrics

### Why Coverage Alone Fails
- **Coverage theater**: 100% line coverage, 0% mutation survival
- **Dead code**: Coverage includes unreachable branches
- **Mock overload**: Tests pass with mocked dependencies, fail in production
- **No assertion depth**: Tests that run but don't verify behavior
- **Parameter sensitivity**: Tests pass with wrong values, wrong execution order

### The Effectiveness Hexagon
Your test suite should be audited across **six dimensions**:

1. **Mutation Score** — Can tests catch intentional bugs?
2. **Branch/Path Coverage** — Are all decision paths tested?
3. **Assertion Depth** — Do tests verify the *right* things?
4. **Dependency Fidelity** — Real vs. mocked; isolation vs. integration
5. **Error Case Coverage** — Happy path vs. sad path ratio
6. **Maintainability** — Are tests brittle, flaky, or maintainable?

---

## II. STAGE 1: TEST SUITE INVENTORY & CLASSIFICATION

### Input: Jest Configuration Analysis
**File locations to audit:**
- Root `jest.config.js` (monorepo config)
- `apps/*/jest.config.js` (per-app overrides)
- `libs/*/jest.config.js` (shared library configs)

**What to extract:**
```typescript
interface JestAuditContext {
  // Coverage thresholds claimed
  coverageThreshold: {
    global: { lines: number; branches: number; functions: number; statements: number };
    [path: string]: Record<string, number>;
  };
  
  // Test file discovery
  testMatch: string[];
  testPathIgnorePatterns: string[];
  
  // Setup & teardown
  setupFilesAfterEnv: string[];
  testEnvironment: 'jsdom' | 'node' | 'custom';
  
  // Mocking strategy
  moduleNameMapper: Record<string, string>; // Alias → Mock path
  collectCoverageFrom: string[];
  
  // Execution
  maxWorkers: number;
  testTimeout: number;
}
```

**Questions to answer:**
- [ ] Is each app/lib using `jsdom` (Angular) vs. `node` (NestJS)?
- [ ] Are there hardcoded test-ignore patterns hiding weak tests?
- [ ] What's the ratio of `setupFilesAfterEnv` complexity?
- [ ] Are moduleNameMapper aliases masking untested dependencies?

---

## III. STAGE 2: TEST PATTERN DETECTION (Angular)

### Angular-Specific Anti-Patterns

#### ❌ Anti-Pattern 1: Shallow Component Tests
```typescript
// BAD: Tests component exists, not behavior
it('should create', () => {
  expect(component).toBeTruthy(); // ← 0 signal
});

// Also BAD: Mocks everything, tests nothing
TestBed.configureTestingModule({
  declarations: [MyComponent],
  providers: [{ provide: SomeService, useValue: {} }] // ← Empty mock!
});
```

**Audit check:**
- Count tests with only `.toBeTruthy()` or `.toBeDefined()`
- Flag services mocked with empty objects `{}`
- Identify tests that never call `fixture.detectChanges()`

#### ❌ Anti-Pattern 2: Unverified HTTP Calls
```typescript
// BAD: HttpClientTestingModule not used
it('should fetch data', (done) => {
  service.getData().subscribe(() => {
    expect(true).toBe(true); // ← Doesn't verify the HTTP call
    done();
  });
});
```

**Audit check:**
```typescript
// Count tests using HttpTestingController
// Flag tests with HttpClient but no `httpMock.expectOne()`
// Verify all HTTP calls are verified or flushed
const hasVerification = testContent.includes('expectOne|flush|verify');
const usesBadHttpPattern = testContent.includes('subscribe') && !hasVerification;
```

#### ❌ Anti-Pattern 3: Broken Change Detection
```typescript
// BAD: No detectChanges after input change
component.input = newValue;
expect(component.output).toBe(expected); // ← May be stale
```

**Audit check:**
- Count `@Input()` assignments without subsequent `detectChanges()`
- Flag tests that set properties on `component` object directly

#### ❌ Anti-Pattern 4: Mocked Signal/Observables
```typescript
// BAD: Signal mocked as a plain object
TestBed.configureTestingModule({
  providers: [
    {
      provide: DataService,
      useValue: { data$: { subscribe: jasmine.createSpy() } }
    }
  ]
});
```

**Audit check:**
- Identify mocked services with `subscribe()` spy but no return value
- Flag tests that mock `Signal<T>` without using `signal()` factory

---

## IV. STAGE 3: TEST PATTERN DETECTION (NestJS)

### NestJS-Specific Anti-Patterns

#### ❌ Anti-Pattern 1: Provider Mocking Without Injection Testing
```typescript
// BAD: Mocks the Guard but never tests the actual Guard logic
const module = await Test.createTestingModule({
  controllers: [MyController],
  providers: [
    { provide: AuthGuard, useValue: { canActivate: () => true } } // ← Guard not tested
  ]
}).compile();
```

**Audit check:**
- Count Guard/Interceptor/Middleware tests vs. controller tests
- Flag controllers that mock Guards with `() => true`
- Identify Guards with <5 test cases (insufficient decision coverage)

#### ❌ Anti-Pattern 2: Incomplete DTO Validation
```typescript
// BAD: No test for invalid DTO
it('should create user', async () => {
  const dto = { email: 'valid@test.com', password: 'pass' };
  expect(await service.create(dto)).toBeDefined(); // ← Only happy path
});
```

**Audit check:**
- Count tests per DTO class vs. number of validation decorators
- Rule: **minimum 2 tests per validation rule** (valid + invalid case)
- Flag services/controllers with <2x tests per endpoint

#### ❌ Anti-Pattern 3: Database Query Tests Without Assertions
```typescript
// BAD: Spies on query but doesn't verify the query itself
it('should query users by role', async () => {
  jest.spyOn(repo, 'find');
  await service.getUsersByRole('admin');
  expect(repo.find).toHaveBeenCalled(); // ← Doesn't verify the WHERE clause
});
```

**Audit check:**
- Count `.toHaveBeenCalled()` vs. `.toHaveBeenCalledWith()`
- Flag repository methods without `.toHaveBeenCalledWith(expectedQuery)`
- Identify tests that spy on `find/save/delete` without verifying arguments

#### ❌ Anti-Pattern 4: Unhandled Promise Rejections
```typescript
// BAD: Never tests error path
it('should handle errors', async () => {
  // Mock returns a rejected promise, but test doesn't catch it
  jest.spyOn(service, 'risky').mockRejectedValue(new Error('DB down'));
  await controller.risky(); // ← Rejection swallowed
});
```

**Audit check:**
- Count `.mockResolvedValue()` vs. `.mockRejectedValue()` usage
- Flag services/controllers without try-catch test blocks
- Identify tests that mock errors but don't verify error handling

---

## V. STAGE 4: MUTATION TESTING REPORT (Simulated)

### What is Mutation Testing?
Intentionally introduce bugs (mutations) and verify tests catch them.

**Examples:**
```typescript
// Original code
if (age >= 18) return 'ADULT';

// Mutation 1: Change >= to >
if (age > 18) return 'ADULT'; // Does your test for age=18 catch this?

// Mutation 2: Return wrong value
if (age >= 18) return 'MINOR'; // Does your test verify the string value?

// Mutation 3: Remove the check
return 'ADULT'; // Does your test pass when the condition is ignored?
```

### Stryker.js Integration (Recommendation)
```bash
npm install --save-dev @stryker-mutator/core @stryker-mutator/jest-runner

# stryker.conf.json
{
  "testRunner": "jest",
  "mutator": {
    "excludedMutations": ["StringLiteral"], // Adjust per context
    "plugins": ["typescript"]
  },
  "checkers": ["typescript"],
  "ignoreStatic": true
}

# Run mutation analysis
stryker run
```

### Simulated Mutation Score Calculation
Without running Stryker, estimate by:
1. Count conditional statements (if/else/switch)
2. Count tests for each condition → **Branch coverage**
3. Count assertion types used
4. If Branch coverage < 85%, **mutation score likely < 70%**

**Scoring:**
- **90%+ Mutation Score**: High-quality tests, likely to catch real bugs
- **70-89%**: Good, but watch for shallow assertions
- **<70%**: Tests are theater; immediate audit required

---

## VI. STAGE 5: COMPREHENSIVE AUDIT CHECKLIST

### A. Code-Level Checks

#### Angular Components (`*.component.spec.ts`)
```typescript
[ ] Shallow component test only? (FAIL)
[ ] @Input/@Output tested with real bindings? (PASS)
[ ] Template rendering verified? (e.g., getByTestId, query selectors)
[ ] OnInit/OnDestroy lifecycle tested? (subscription cleanup)
[ ] Change detection strategy (OnPush) tested with explicit detectChanges()?
[ ] HTTP calls verified with HttpTestingController?
[ ] Error boundaries tested (try-catch, error handlers)?
[ ] Async operations (promises/observables) properly handled?
```

#### Angular Services (`*.service.spec.ts`)
```typescript
[ ] Real dependencies vs. all mocked?
[ ] HTTP endpoints with full request/response verification?
[ ] Error scenarios tested (throw, reject, timeout)?
[ ] Observables tested for multiple subscribers?
[ ] RxJS operators tested (map, filter, switchMap, etc.)?
[ ] Side effects verified (localStorage, console, etc.)?
```

#### NestJS Controllers (`*.controller.spec.ts`)
```typescript
[ ] Guard execution verified (canActivate() return value)?
[ ] Interceptor execution verified (request/response transform)?
[ ] DTO validation tested (using class-validator decorators)?
[ ] HTTP status codes correct (200, 400, 401, 500)?
[ ] Error responses tested (HttpException, custom exceptions)?
[ ] Query/Path parameters parsed correctly?
[ ] Request body transformations verified?
```

#### NestJS Services (`*.service.spec.ts`)
```typescript
[ ] Database interactions verified (with typeorm mock)?
[ ] Transaction rollback tested on failure?
[ ] Dependency injection validated?
[ ] Business logic decision paths covered?
[ ] Edge cases tested (null, undefined, empty arrays)?
```

#### NestJS Guards/Interceptors
```typescript
[ ] Guard logic for allowed vs. denied?
[ ] Interceptor transforms request/response?
[ ] Error handling in middleware?
[ ] Timing/performance impact verified?
```

### B. Test Suite Metrics

```typescript
interface TestAuditMetrics {
  // Coverage
  lineCoverage: number; // %
  branchCoverage: number; // %
  functionCoverage: number; // %
  
  // Anti-patterns
  onlyTruthy: number; // Count of .toBeTruthy() tests
  emptyMocks: number; // Count of { provide: X, useValue: {} }
  asyncWithoutDone: number; // async tests without proper handling
  noAssertions: number; // Tests with no expect()
  
  // Positive signals
  hasIntegrationTests: boolean; // Tests with real dependencies
  hasMutationAnalysis: boolean; // Stryker or similar
  hasErrorCaseTests: boolean; // sad path coverage
  hasEndToEndTests: boolean; // Real HTTP calls, real DB
  
  // Maintainability
  avgTestSize: number; // Lines per test
  avgSetupSize: number; // Lines of beforeEach
  duplicateTestPatterns: number; // % of copy-paste tests
  maintainabilityScore: number; // 0-100, based on readability
}
```

---

## VII. STAGE 6: ENFORCEMENT MECHANISMS

### 1. Pre-Commit Hooks
```json
{
  "husky": {
    "hooks": {
      "pre-commit": "npm run test:coverage && npm run test:mutation"
    }
  }
}
```

### 2. CI/CD Pipeline Checks
```yaml
# GitHub Actions / GitLab CI
test-effectiveness:
  script:
    - npm run test:coverage
    - npm run test:mutation
    - npm run test:audit
  artifacts:
    reports:
      coverage: coverage/coverage.xml
  coverage: '/Lines\s*:\s*(\d+\.\d+)%/'
  allow_failure: false # Hard gate
  
quality-gates:
  - coverage.lines >= 85
  - coverage.branches >= 80
  - mutation.score >= 75 # Mutation score gate
  - linting.errors == 0
```

### 3. Test Review Checklist (Code Review)
Add to your PR template:
```markdown
## Test Effectiveness Checklist
- [ ] Tests include both happy path and error cases
- [ ] No shallow `.toBeTruthy()` tests
- [ ] HTTP calls verified with HttpTestingController (Angular)
- [ ] Mock dependencies are realistic, not empty objects
- [ ] Async operations properly handled (done callback, fakeAsync)
- [ ] Change detection triggered (Angular components)
- [ ] Guard/Interceptor logic tested (NestJS)
- [ ] DTO validations tested (NestJS)
- [ ] No tests ignored or skipped (xdescribe, xit)
- [ ] Test names are descriptive (What, Given, Then pattern)
```

### 4. Automated Test Quality Scoring
Create a custom Jest reporter that flags anti-patterns:

```typescript
// jest-quality-reporter.js
class TestQualityReporter {
  onTestResult(test, testResult) {
    const antiPatterns = {
      onlyTruthy: testResult.numTodos > 0,
      emptyAssertions: /expect\(\)\./.test(testResult.testFilePath),
      // ... more checks
    };
    
    if (Object.values(antiPatterns).some(Boolean)) {
      console.warn(`⚠️ ${test.path} has quality issues`);
    }
  }
}
```

---

## VIII. RECOMMENDED TESTING PATTERNS

### Angular: Best Practice Component Test
```typescript
describe('MyComponent', () => {
  let component: MyComponent;
  let fixture: ComponentFixture<MyComponent>;
  let service: MyService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [MyComponent],
      providers: [MyService], // ← Real service, not mocked
      imports: [HttpClientTestingModule]
    }).compileComponents();

    fixture = TestBed.createComponent(MyComponent);
    component = fixture.componentInstance;
    service = TestBed.inject(MyService);
  });

  it('should display user data when loaded', fakeAsync(() => {
    // ARRANGE: Set up realistic data
    const mockUser = { id: 1, name: 'John', role: 'admin' };
    const httpMock = TestBed.inject(HttpTestingController);

    // ACT: Trigger component initialization
    fixture.detectChanges();

    // ASSERT: Verify HTTP request
    const req = httpMock.expectOne('/api/user/1');
    expect(req.request.method).toBe('GET');
    req.flush(mockUser);

    // ASSERT: Verify component state
    expect(component.user).toEqual(mockUser);
    expect(component.userName).toBe('John');

    // ASSERT: Verify template rendering
    fixture.detectChanges();
    const nameElement = fixture.debugElement.query(By.css('[data-testid="user-name"]'));
    expect(nameElement.nativeElement.textContent).toContain('John');

    httpMock.verify();
  }));

  it('should handle loading errors gracefully', fakeAsync(() => {
    const httpMock = TestBed.inject(HttpTestingController);
    
    fixture.detectChanges();
    
    const req = httpMock.expectOne('/api/user/1');
    req.error(new ErrorEvent('Network error'));
    
    fixture.detectChanges();
    
    expect(component.error).toBeTruthy();
    expect(component.isLoading).toBeFalsy();
    expect(fixture.debugElement.query(By.css('.error-message'))).toBeTruthy();
  }));
});
```

### NestJS: Best Practice Service Test
```typescript
describe('UserService', () => {
  let service: UserService;
  let repository: Repository<User>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: getRepositoryToken(User),
          useClass: Repository // ← Use real repo interface
        }
      ]
    }).compile();

    service = module.get<UserService>(UserService);
    repository = module.get<Repository<User>>(getRepositoryToken(User));
  });

  it('should create a user with valid DTO', async () => {
    // ARRANGE
    const createUserDto = { 
      email: 'test@example.com', 
      password: 'ValidPass123!' 
    };
    const expectedUser = { id: 1, ...createUserDto };
    
    jest.spyOn(repository, 'save').mockResolvedValue(expectedUser);

    // ACT
    const result = await service.create(createUserDto);

    // ASSERT
    expect(result).toEqual(expectedUser);
    expect(repository.save).toHaveBeenCalledWith(expect.objectContaining({
      email: 'test@example.com'
    }));
  });

  it('should reject user with invalid email', async () => {
    const invalidDto = { email: 'invalid-email', password: 'ValidPass123!' };

    // Use class-validator to validate DTO
    const errors = await validate(plainToInstance(CreateUserDto, invalidDto));
    
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].property).toBe('email');
  });

  it('should handle database errors gracefully', async () => {
    const createUserDto = { email: 'test@example.com', password: 'pass' };
    
    jest.spyOn(repository, 'save').mockRejectedValue(
      new Error('Unique constraint violation')
    );

    await expect(service.create(createUserDto)).rejects.toThrow();
  });
});
```

---

## IX. IMPLEMENTATION ROADMAP

### Phase 1: Audit (1-2 weeks)
- [ ] Run this checklist on all test files
- [ ] Generate inventory report
- [ ] Identify top 10 worst-offending test suites
- [ ] Calculate baseline metrics

### Phase 2: Mutation Analysis (1 week)
- [ ] Install Stryker in monorepo
- [ ] Run mutation tests on critical paths
- [ ] Document mutation survival rates
- [ ] Correlate with coverage metrics

### Phase 3: Refactor Weak Tests (2-4 weeks)
- [ ] Rewrite failing tests using best-practice patterns
- [ ] Remove shallow tests
- [ ] Add missing error-case tests
- [ ] Verify mutation score improvement

### Phase 4: Enforcement (Ongoing)
- [ ] Enable mutation testing in CI/CD
- [ ] Add pre-commit hooks
- [ ] Train teams on checklist
- [ ] Monthly audit reports

### Phase 5: Continuous Improvement (Quarterly)
- [ ] Trend analysis (coverage over time)
- [ ] Mutation score targets
- [ ] Test execution time optimization
- [ ] New patterns/anti-patterns discovered

---

## X. REPORTING & DASHBOARDING

### Executive Summary Report Template
```
TEST EFFECTIVENESS AUDIT REPORT
Generated: 2024-Q1

HEADLINE METRICS
├── Line Coverage: 92% (Target: 85%+) ✅
├── Branch Coverage: 78% (Target: 80%+) ⚠️
├── Mutation Score: 62% (Target: 75%+) ❌
└── Test Count: 1,247 tests

ANTI-PATTERN INVENTORY
├── Shallow Tests (.toBeTruthy): 43 instances ❌
├── Empty Mocks: 12 instances ⚠️
├── Skipped Tests: 3 instances ⚠️
└── Async Misuse: 8 instances ⚠️

RISK ASSESSMENT
├── High Risk (Mutation < 50%): UserService, AuthGuard, PaymentProcessor
├── Medium Risk (Mutation 50-75%): ComponentA, RepositoryB
└── Low Risk (Mutation > 85%): ValidationService, UtilsLibrary

RECOMMENDATIONS (Priority Order)
1. Rewrite UserService tests → Estimated +25% mutation score
2. Enforce DTO validation tests → Estimated +8% mutation score
3. Add error-case coverage → Estimated +12% mutation score
4. Remove 43 shallow tests → Estimated +5% maintainability
```

---

## XI. GLOSSARY & FURTHER READING

| Term | Definition |
|------|-----------|
| **Mutation Testing** | Introduce intentional bugs; tests should catch them |
| **Branch Coverage** | % of if/else/switch paths executed |
| **Mutation Score** | % of mutations caught by tests (0-100) |
| **Dead Code** | Code covered by tests but unreachable in production |
| **Test Smell** | Anti-patterns that indicate poor test quality |
| **Flaky Test** | Test that sometimes passes, sometimes fails (non-deterministic) |
| **Integration Test** | Tests multiple units/components together |
| **Unit Test** | Tests single function/class in isolation |

**Tools:**
- **Stryker.js**: Mutation testing framework (JS/TS)
- **Istanbul/nyc**: Code coverage reporting
- **Jest**: Testing framework (already using)
- **@testing-library**: DOM testing utilities (React/Angular)
- **ts-morph**: AST analysis (for automated code pattern detection)

