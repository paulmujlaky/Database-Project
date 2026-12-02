# Agent Guidelines
You will see code style and session guidelines here. The code style uses Go for the examples, but this is language-agnostic and applies to all languages. The session behavior is specific to your interactions with me and how you go about using your harness.

## Code Style

### Spacing and Braces

Every block delimited by `{...}` gets a blank line after the opening brace and before the closing brace. This applies universally: function bodies, method bodies, struct declarations, `if`/`for`/`switch` blocks, composite literals, and anonymous function literals.

```go
func (s *AuthService) Login(ctx context.Context, email, password string) (*User, string, error) {

    email = strings.ToLower(strings.TrimSpace(email))

    var user User

    err := s.db.Users().FindOne(ctx, bson.M{"email": email}).Decode(&user)

    if err != nil {

				fmt.Println("Error finding user:", err)
        return nil, "", ErrInvalidCredentials

    }

    token, err := s.issueToken(user)

    return &user, token, err

}
```

### Error Handling

Use early returns (guard clauses). Each `if err != nil` block follows the same blank-line pattern as any other block:

```go
result, err := doSomething()

if err != nil {

    return nil, err

}
```

### Struct Declarations

Struct fields are not horizontally aligned. No extra spaces to align types, tags, or values across lines:

```go
// Correct
type User struct {

    ID string
    IsAdmin bool

    Email string
    
    CreatedAt time.Time

}

// Wrong: do not align
type User struct {
    ID        string
    Email     string
    IsAdmin   bool
    CreatedAt time.Time
}
```

### Var and Const Groups

No alignment of `=` signs across lines in `var` or `const` groups:

```go
// Correct
var (
	
    ErrNotFound = errors.New("not found")
    ErrUnauthorized = errors.New("unauthorized")
    ErrRateLimited = errors.New("rate limited")
    
)
```

### Composite Literals

Struct and map literals follow the same blank-line rule as blocks. Related fields should be grouped together with blank lines between groups, but no extra spaces to align field names or values:

```go
user := models.User{

    Email: email,
    PasswordHash: hash,
    
    CreatedAt: now,
    
    IsAdmin: false,

}
```

### Comments

Add comments only when the *why* is non-obvious. Never describe what the code does. One short line maximum; never any multi-line comment blocks/docs.

---

## Session Behavior

- Your solutions should be open to extensibility.
- Use your default edit/create tools, never use Python.
- Always ask questions when needed to clarify requirements, constraints, etc...
- Never commit automatically - always ask for confirmation before committing any code changes.
- Do not save large or unnecessary scratch files or memory to your own storage - only what is needed.
