# React Query Configuration

This project now uses React Query (@tanstack/react-query) for server state management alongside the existing UserContext for authentication state.

## Setup

React Query is configured at the root level in `src/App.tsx` with the following providers:

```tsx
<QueryClientProvider client={queryClient}>
  <RouterProvider router={router} />
</QueryClientProvider>
```

## Architecture

- **React Query**: Manages server state (API data, caching, synchronization)
- **UserContext**: Manages authentication state (user profile, auth tokens, logout)

This separation of concerns allows:

- Server data to be cached and synchronized efficiently
- Authentication state to be accessible throughout the app
- Both systems to work together seamlessly

## Configuration

The QueryClient is configured in `src/lib/queryClient.ts` with:

```typescript
{
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 1,
    },
  },
}
```

## Custom Hooks

### User Profile Hooks (`src/hooks/useUserQuery.ts`)

```typescript
// Fetch user profile
const { data: user, isLoading, error } = useUserProfile();

// Update user profile
const updateProfile = useUpdateUserProfile();
updateProfile.mutate({ name: "New Name" });
```

### Department Hooks (`src/hooks/useDepartments.ts`)

```typescript
// Fetch all departments
const { data: departments, isLoading } = useDepartments();

// Fetch single department
const { data: department } = useDepartment(departmentId);

// Create department
const createDepartment = useCreateDepartment();
createDepartment.mutate({
  name: "Engineering",
  type: "Technical",
  // ...
});

// Update department
const updateDepartment = useUpdateDepartment();
updateDepartment.mutate({
  id: 1,
  data: { name: "Updated Name" },
});

// Delete department
const deleteDepartment = useDeleteDepartment();
deleteDepartment.mutate(departmentId);
```

## Query Keys Pattern

Query keys are organized using factory functions:

```typescript
export const departmentKeys = {
  all: ["departments"] as const,
  lists: () => [...departmentKeys.all, "list"] as const,
  list: (filters?: string) => [...departmentKeys.lists(), filters] as const,
  details: () => [...departmentKeys.all, "detail"] as const,
  detail: (id: number) => [...departmentKeys.details(), id] as const,
};
```

This pattern allows for:

- Easy invalidation of related queries
- Type-safe query keys
- Clear organization of cache structure

## Usage Example

Here's how to convert a component to use React Query:

### Before (without React Query):

```typescript
const [departments, setDepartments] = useState([]);
const [loading, setLoading] = useState(false);

useEffect(() => {
  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await api.get("/departments/");
      setDepartments(response.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };
  fetchData();
}, []);
```

### After (with React Query):

```typescript
import { useDepartments } from "@/hooks/useDepartments";

const { data: departments, isLoading, error } = useDepartments();
```

## Benefits updated

1. **Automatic Caching**: Data is cached and reused across components
2. **Background Updates**: Data stays fresh with automatic refetching
3. **Optimistic Updates**: UI updates immediately before server confirmation
4. **Error Handling**: Built-in error and loading states
5. **Deduplication**: Multiple components can request the same data without duplicate requests
6. **Garbage Collection**: Old data is automatically cleaned up

## Dev Tools

To enable React Query DevTools for debugging, install the devtools package:

```bash
npm install @tanstack/react-query-devtools
```

Then add to `src/App.tsx`:

```typescript
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";

<QueryClientProvider client={queryClient}>
  <RouterProvider router={router} />
  <ReactQueryDevtools initialIsOpen={false} />
</QueryClientProvider>;
```

## Creating New Query Hooks

Follow this pattern when creating hooks for new resources:

```typescript
// 1. Define query keys
export const resourceKeys = {
  all: ["resource"] as const,
  lists: () => [...resourceKeys.all, "list"] as const,
  details: () => [...resourceKeys.all, "detail"] as const,
  detail: (id: number) => [...resourceKeys.details(), id] as const,
};

// 2. Create query hook
export function useResource() {
  return useQuery({
    queryKey: resourceKeys.lists(),
    queryFn: async () => {
      const response = await api.get("/resource/");
      return response.data;
    },
  });
}

// 3. Create mutation hooks
export function useCreateResource() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data) => {
      const response = await api.post("/resource/", data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: resourceKeys.lists() });
    },
  });
}
```

## Integration with UserContext

The UserContext continues to work as before. You can use both together:

```typescript
function Component() {
  const { user, logout } = useUser(); // From UserContext
  const { data: departments } = useDepartments(); // From React Query

  return (
    <div>
      <p>Welcome {user?.username}</p>
      <ul>
        {departments?.map((dept) => (
          <li key={dept.id}>{dept.name}</li>
        ))}
      </ul>
    </div>
  );
}
```

## Migration Strategy

1. Keep UserContext for authentication state
2. Gradually migrate API calls to React Query hooks
3. Start with frequently accessed data (e.g., departments, users list)
4. Remove local state management as hooks are adopted
5. Leverage cache invalidation for related data updates
