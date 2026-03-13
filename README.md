# GlowReview

GlowReview is a user-driven beauty product discovery and review platform. Users can browse products by category, save favorites, read reviews from the community, and share their own experiences.

## Features

- **Discover Page** — Browse beauty products filtered by category (Skincare, Makeup, Haircare, Fragrance, Nails)
- **Product Detail** — View product info, aggregate rating, and community reviews
- **Write Reviews** — Users can submit product reviews and share their thoughts with the beauty community
- **Delete and Edit Reviews** — Users can edit and delete their own reviews
- **Favorites** — Heart a product to save it; view your saved products on your profile
- **My Reviews** — See all reviews you've written in one place on your profile page
- **Authentication** — Sign up and sign in with email/password via Supabase Authentication

## Technologies Used

| Technology | Purpose |
|---|---|
| [React 19](https://react.dev/) | UI framework |
| [Vite](https://vitejs.dev/) | Build tool and dev server |
| [React Router v7](https://reactrouter.com/) | Client-side routing |
| [Supabase](https://supabase.com/) | Database, authentication, and row-level security |
| [LoremFlickr](https://loremflickr.com/) | Category-relevant placeholder product images |
| CSS (vanilla) | Styling |

## Supabase Schema

Four tables are required:

**`profiles`** — created automatically via trigger on `auth.users`
| Column | Type |
|---|---|
| id | uuid (references auth.users) |
| username | text |
| display_name | text |
| created_at | timestamptz |

**`products`**
| Column | Type |
|---|---|
| id | uuid |
| name | text |
| brand | text |
| category | text |
| description | text |
| image_url | text |
| rating | float4 |

**`favorites`**
| Column | Type |
|---|---|
| id | uuid |
| user_id | uuid (references profiles) |
| product_id | uuid (references products) |
| created_at | timestamptz |

**`reviews`**
| Column | Type |
|---|---|
| id | uuid |
| user_id | uuid (references profiles) |
| product_id | uuid (references products) |
| rating | int2 (1–5) |
| body | text |
| created_at | timestamptz |

## Setup Instructions

### Prerequisites
- Node.js 18+
- A [Supabase](https://supabase.com/) project

### 1. Clone the repository

```bash
git clone <repo-url>
cd midterm_project
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file at the project root:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 4. Set up the database

Create the four tables described in the schema section above in your Supabase project. Enable Row-Level Security and add appropriate policies.

Add a trigger to auto-create a profile row on user sign-up:

```sql
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, display_name)
  values (new.id, new.raw_user_meta_data->>'username', new.raw_user_meta_data->>'display_name');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
```

### 5. Run the development server

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Known Limitations

- **No real product images** — Product images are stock images and are not brand-accurate.
- **No dynamic aggregate rating** — The rating displayed on a product is stored in the database and does not recalculate automatically as users submit reviews.
- **No profile editing** — Users cannot update their display name, username, or profile picture after sign-up.
- **No email verification** — Supabase email confirmation is not enforced; users can sign in immediately after registration.
- **Mock product data only** — Products are manually seeded into the database and are not sourced from a live retailer API.
