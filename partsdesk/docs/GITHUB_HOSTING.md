# Put PartsDesk online with GitHub Pages

You will get two links: one to the code and one to the working website. It is free. Use a laptop, because a phone browser cannot upload folders.

## Part 1: Put the code on GitHub

1. Go to https://github.com and sign up or sign in.
2. Press **+** at the top right, then **New repository**.
3. Repository name: `partsdesk`. Choose **Public**. Leave the README option off, because the project has one. Press **Create repository**.
4. On the next page, press the link **uploading an existing file**.
5. Unzip the project on your laptop and open the `partsdesk` folder, so you can see `index.html`.
6. Select everything **inside** that folder (Ctrl+A, or Cmd+A on a Mac) and drag it onto the GitHub page. Wait for all files to finish.
7. Press **Commit changes**.

Check: `index.html` must be visible on the first page of the repository. If you see only a folder named `partsdesk`, you uploaded the folder itself. Delete it and repeat steps 5 to 7.

## Part 2: Turn on the website

1. In the repository, open **Settings**, then **Pages** in the left menu.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Set **Branch** to `main` and the folder to `/ (root)`. Press **Save**.
4. Wait a minute or two and reload the page. Your link appears at the top:

   `https://YOUR-USERNAME.github.io/partsdesk/`

5. Open the link in a private window to check that it works for other people.

## Part 3: Show your teacher

Send both links:

- Website: `https://YOUR-USERNAME.github.io/partsdesk/`
- Code: `https://github.com/YOUR-USERNAME/partsdesk`

On the repository's first page, press the gear next to **About** and paste the website link there too.

The README has a five-minute demonstration to follow. Your teacher will see the sample data, not changes you made on your own laptop, because data stays in each browser.

## Changing something later

Open the file on GitHub, press the pencil, edit it and press **Commit changes**. The website updates in a minute or two. If you still see the old version, press Ctrl+F5.

## The same upload with Git commands

If Git is installed, open a terminal inside the `partsdesk` folder and run:

```
git init
git add .
git commit -m "PartsDesk prototype"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/partsdesk.git
git push -u origin main
```

Then do Part 2.

## If something goes wrong

| You see | Do this |
| --- | --- |
| 404 page | Wait two minutes. Then check that `index.html` is on the first page of the repository and that Pages uses `main` and `/ (root)`. |
| Page with no colours or a blank page | The `css` or `js` folder did not upload. Upload them again. |
| Pages asks you to upgrade | The repository is private. Go to **Settings**, **General**, scroll to **Danger Zone** and change it to public. |
