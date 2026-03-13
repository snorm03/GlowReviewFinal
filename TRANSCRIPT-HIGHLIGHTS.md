# Transcript Highlights
## Initial prompt:
-  I want to create a full-stack web application project. My idea is a website where users can see user-generated reviews of beauty products (makeup, hair, skincare, etc.) all in one place. The main pages will be home, profile, and discover. I want to use React + Vite for my front end, Supabase for my backend, and PostgreSQL (via Supabase) for my database. Can you first build the skeleton of the website and then we will proceed step-by-step to build out the features for each page. 

## Creating Sign-up Form
- Let's start by creating a sign in/up form. When the user clicks the 'sign in' button on the home screen, they should be taken to a sign in form with a field for username/email and a field for password. Below the two fields, there should be a link that says 'New here? Sign up' When the user clicks the link, they should be taken to a sign up form that has the following fields:       FirstName                                                                 Lastname                                                               Username                                                      Email address                                                         Create Password                                                        Confirm Password                                                              
- Use regular expressions to ensure users are inputting the correct information into each field. We'll do validation testing later on. Use the current color pallete and design for the forms.   

## Creating Discovery Page
- Let's work on the discovery page. Here, I need to have a database of products from multiple brands and beauty retailers. I currently have a hard-coded list. I'm not sure what the protocol is for fetching these products or whether it is permissible to do so. Given this is a project website, do you think it would be better to store mock product information in the database or fetch product\data from retailers? 

## Developing Product Review Feature
- The like button is working as expected—the product is save to the favorites list on tap and is removed when tapped again. Let's make each product interactive. When the user clicks on the product, they should be taken to a screen for that specific product where they can see a larger image of the       
product, a product description, a rating, and reviews from other users. There should also be a button allowing the user to write a review right below the product image. 