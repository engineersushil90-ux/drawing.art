import { CommonModule } from '@angular/common';
import { Component, HostListener, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { DrawingsService } from '../../core/services/drawings.service';
import { STORY_LIST } from './stories';
import type { Story, StoryPicture } from './stories';

@Component({
  selector: 'app-hindi-comics',
  imports: [CommonModule, RouterModule],
  templateUrl: './hindi-comics.component.html',
  styleUrl: './hindi-comics.component.scss'
})
export class HindiComicsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly drawingsService = inject(DrawingsService);
  stories: Story[] = [];
  selectedStoryId = this.route.snapshot.queryParamMap.get('story') ?? this.stories[0]?.id ?? '';
  enlargedImage: StoryPicture | null = null;
  storiesLoadError = false;

  constructor() {
    this.refreshStories();
    this.drawingsService.storyLibraryChanges$.subscribe(stories => {
      this.stories = stories;
      if (!stories.some(story => story.id === this.selectedStoryId)) this.selectedStoryId = stories[0]?.id ?? '';
    });
    this.route.queryParamMap.subscribe(params => {
      const storyId = params.get('story');
      if (storyId && this.stories.some(story => story.id === storyId)) this.selectedStoryId = storyId;
    });
  }

  get selectedStory(): Story | undefined {
    return this.stories.find(story => story.id === this.selectedStoryId) ?? this.stories[0];
  }

  get storyPages(): Array<{ paragraphs: string[]; picture?: StoryPicture }> {
    const story = this.selectedStory;
    if (!story) return [];
    const pageCount = Math.max(1, story.images.length);
    const pages = Array.from({ length: pageCount }, (_, index) => ({
      paragraphs: [] as string[],
      picture: story.images[index]
    }));
    story.paragraphs.forEach((paragraph, index) => {
      const pageIndex = story.paragraphs.length
        ? Math.min(pageCount - 1, Math.floor(index * pageCount / story.paragraphs.length))
        : 0;
      pages[pageIndex].paragraphs.push(paragraph);
    });
    return pages;
  }

  private refreshStories(): void {
    this.drawingsService.getStories().subscribe({ next: stories => {
      this.storiesLoadError = false;
      this.stories = stories;
      const requestedId = this.route.snapshot.queryParamMap.get('story');
      if (requestedId && stories.some(story => story.id === requestedId)) this.selectedStoryId = requestedId;
      else if (!stories.some(story => story.id === this.selectedStoryId)) this.selectedStoryId = stories[0]?.id ?? '';
    }, error: () => {
      this.stories = [];
      this.selectedStoryId = '';
      this.storiesLoadError = true;
    } });
  }

  @HostListener('window:focus')
  refreshStoriesWhenFocused(): void {
    this.refreshStories();
  }

  @HostListener('window:storage', ['$event'])
  syncLocalStoryChanges(event: StorageEvent): void {
    if (event.key !== 'drawing-art-story-library' || !event.newValue) return;
    try {
      const stories = JSON.parse(event.newValue) as Story[];
      this.stories = stories;
      this.storiesLoadError = false;
      if (!stories.some(story => story.id === this.selectedStoryId)) this.selectedStoryId = stories[0]?.id ?? '';
    } catch {
      this.storiesLoadError = true;
    }
  }

  selectStory(id: string): void {
    this.selectedStoryId = id;
    this.enlargedImage = null;
    this.router.navigate([], { relativeTo: this.route, queryParams: { story: id }, queryParamsHandling: 'merge' });
  }

  @HostListener('document:keydown.escape')
  closeImage(): void { this.enlargedImage = null; }
}
