import { CommonModule } from '@angular/common';
import { Component, HostListener, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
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
  stories: Story[] = STORY_LIST;
  selectedStoryId = this.route.snapshot.queryParamMap.get('story') ?? this.stories[0]?.id ?? '';
  enlargedImage: StoryPicture | null = null;

  constructor() {
    this.refreshStories();
    this.router.events.pipe(filter(event => event instanceof NavigationEnd)).subscribe(() => this.refreshStories());
    this.route.queryParamMap.subscribe(params => {
      const storyId = params.get('story');
      if (storyId && this.stories.some(story => story.id === storyId)) this.selectedStoryId = storyId;
    });
  }

  get selectedStory(): Story | undefined {
    return this.stories.find(story => story.id === this.selectedStoryId) ?? this.stories[0];
  }

  private refreshStories(): void {
    this.drawingsService.getStories().subscribe({ next: stories => {
      this.stories = stories;
      const requestedId = this.route.snapshot.queryParamMap.get('story');
      if (requestedId && stories.some(story => story.id === requestedId)) this.selectedStoryId = requestedId;
      else if (!stories.some(story => story.id === this.selectedStoryId)) this.selectedStoryId = stories[0]?.id ?? '';
    } });
  }

  selectStory(id: string): void {
    this.selectedStoryId = id;
    this.enlargedImage = null;
    this.router.navigate([], { relativeTo: this.route, queryParams: { story: id }, queryParamsHandling: 'merge' });
  }

  @HostListener('document:keydown.escape')
  closeImage(): void { this.enlargedImage = null; }
}
